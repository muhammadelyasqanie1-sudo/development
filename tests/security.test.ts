import { beforeEach, afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createUser, freshDb } from "./helpers";
import { getDb } from "../src/lib/db";
import { decryptText, encryptText, generateTotpCode, generateTotpSecret, hashPassword, verifyPassword, verifyTotp } from "../src/lib/security";
import { handleStripeWebhook } from "../src/lib/payments/stripe";
import { getWalletBalance } from "../src/lib/wallet";
import { hasValidOrigin } from "../src/lib/api";

describe("security primitives", () => {
  it("hashes and verifies passwords, rejects a wrong password", () => {
    const hash = hashPassword("A-strong-password1");
    assert.ok(hash.startsWith("scrypt$"));
    assert.equal(verifyPassword("A-strong-password1", hash), true);
    assert.equal(verifyPassword("A-strong-password2", hash), false);
    assert.equal(verifyPassword("anything", "not-a-hash"), false);
  });

  it("encrypts and decrypts text with authenticated encryption", () => {
    const secret = "Your code is 482913";
    const payload = encryptText(secret);
    assert.notEqual(payload, secret);
    assert.equal(decryptText(payload), secret);
    const parts = payload.split(".");
    const tampered = `${parts[0]}.${parts[1]}.${parts[2]}.${parts[3].slice(0, -2)}AA`;
    assert.throws(() => decryptText(tampered));
  });

  it("generates and verifies TOTP codes", () => {
    const secret = generateTotpSecret();
    const code = generateTotpCode(secret);
    assert.match(code, /^\d{6}$/);
    assert.equal(verifyTotp(secret, code), true);
    assert.equal(verifyTotp(secret, "000000" === code ? "111111" : "000000"), false);
    assert.equal(verifyTotp(secret, "abc"), false);
  });
});

describe("origin guard", () => {
  function request(headers: Record<string, string>) {
    return new Request("http://localhost:3000/api/auth/login", { method: "POST", headers });
  }

  it("accepts a same-host origin and requests without an Origin header", () => {
    assert.equal(hasValidOrigin(request({ origin: "https://vantel.example", host: "vantel.example" })), true);
    assert.equal(hasValidOrigin(request({ origin: "https://vantel.example", "x-forwarded-host": "vantel.example, proxy.internal", host: "vantel.example" })), true);
    assert.equal(hasValidOrigin(request({ host: "vantel.example" })), true);
  });

  it("rejects a cross-origin request against a public host", () => {
    assert.equal(hasValidOrigin(request({ origin: "https://evil.example", host: "vantel.example" })), false);
    assert.equal(hasValidOrigin(request({ origin: "https://evil.example", host: "vantel.example", "sec-fetch-site": "same-origin" })), false);
    assert.equal(hasValidOrigin(request({ origin: "not a url", host: "vantel.example" })), false);
  });

  it("allows a proxied browser request only when the host is private and the browser says same-origin", () => {
    const proxied = { origin: "https://preview.example", host: "10.0.0.5:3000", "x-forwarded-host": "10.0.0.5:3000" };
    assert.equal(hasValidOrigin(request({ ...proxied, "sec-fetch-site": "same-origin" })), true);
    assert.equal(hasValidOrigin(request({ ...proxied, "sec-fetch-site": "cross-site" })), false);
    assert.equal(hasValidOrigin(request({ ...proxied })), false);
    assert.equal(hasValidOrigin(request({ origin: "https://preview.example", host: "vantel.example", "sec-fetch-site": "same-origin" })), false);
  });
});

describe("Stripe webhook handling", () => {
  const secret = "whsec_test_secret_for_unit_tests";
  const previousSecret = process.env.STRIPE_WEBHOOK_SECRET;

  beforeEach(() => {
    freshDb();
    process.env.STRIPE_WEBHOOK_SECRET = secret;
  });

  afterEach(() => {
    if (previousSecret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
    else process.env.STRIPE_WEBHOOK_SECRET = previousSecret;
  });

  function sign(payload: string, timestamp = Math.floor(Date.now() / 1000), signingSecret = secret) {
    const signature = createHmac("sha256", signingSecret).update(`${timestamp}.${payload}`).digest("hex");
    return `t=${timestamp},v1=${signature}`;
  }

  function seedPendingPayment(userId: string, amountMinor: number): string {
    const paymentId = "pay_test_webhook_1";
    getDb()
      .prepare(
        `INSERT INTO payments (id, user_id, provider, provider_payment_id, amount_minor, currency, status, checkout_url, idempotency_key, created_at)
         VALUES (?, ?, 'stripe', 'cs_test_1', ?, 'USD', 'pending', 'https://checkout.stripe.test/session', 'idem-webhook-1', ?)`,
      )
      .run(paymentId, userId, amountMinor, Date.now());
    return paymentId;
  }

  function eventPayload(paymentId: string, eventId = "evt_test_1") {
    return JSON.stringify({
      id: eventId,
      type: "checkout.session.completed",
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          id: "cs_test_1",
          payment_status: "paid",
          status: "complete",
          amount_total: 1000,
          currency: "usd",
          client_reference_id: paymentId,
          metadata: { payment_id: paymentId },
        },
      },
    });
  }

  it("rejects a missing or invalid signature and leaves the payment pending", async () => {
    const user = createUser();
    const paymentId = seedPendingPayment(user.id, 1000);
    const payload = eventPayload(paymentId);

    const missing = await handleStripeWebhook(payload, null);
    assert.equal(missing.status, 400);
    const wrong = await handleStripeWebhook(payload, sign(payload, Math.floor(Date.now() / 1000), "whsec_wrong"));
    assert.equal(wrong.status, 400);
    const oldTimestamp = await handleStripeWebhook(payload, sign(payload, Math.floor(Date.now() / 1000) - 3600));
    assert.equal(oldTimestamp.status, 400);

    assert.equal(getWalletBalance(user.id), 0);
    const payment = getDb().prepare("SELECT status FROM payments WHERE id = ?").get(paymentId) as { status: string };
    assert.equal(payment.status, "pending");
    const invalidEvents = getDb().prepare("SELECT COUNT(*) AS n FROM payment_events WHERE signature_valid = 0").get() as { n: number };
    assert.ok(invalidEvents.n >= 3);
  });

  it("credits the wallet once for a valid signed event and ignores duplicates", async () => {
    const user = createUser();
    const paymentId = seedPendingPayment(user.id, 1000);
    const payload = eventPayload(paymentId);

    const first = await handleStripeWebhook(payload, sign(payload));
    assert.equal(first.status, 200);
    assert.equal(getWalletBalance(user.id), 1000);

    const payment = getDb().prepare("SELECT status, paid_at FROM payments WHERE id = ?").get(paymentId) as { status: string; paid_at: number | null };
    assert.equal(payment.status, "paid");
    assert.ok(payment.paid_at);

    const ledgerRows = getDb().prepare("SELECT COUNT(*) AS n FROM wallet_transactions WHERE reference = ?").get(`deposit:${paymentId}`) as { n: number };
    assert.equal(ledgerRows.n, 1);

    const duplicate = await handleStripeWebhook(payload, sign(payload));
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.duplicate, true);
    assert.equal(getWalletBalance(user.id), 1000);
    const ledgerAfter = getDb().prepare("SELECT COUNT(*) AS n FROM wallet_transactions WHERE reference = ?").get(`deposit:${paymentId}`) as { n: number };
    assert.equal(ledgerAfter.n, 1);
  });

  it("does not credit a completed session that is not paid", async () => {
    const user = createUser();
    const paymentId = seedPendingPayment(user.id, 1000);
    const payload = JSON.stringify({
      id: "evt_test_unpaid",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: "unpaid", status: "complete", metadata: { payment_id: paymentId } } },
    });
    const result = await handleStripeWebhook(payload, sign(payload));
    assert.equal(result.status, 200);
    assert.equal(getWalletBalance(user.id), 0);
    const payment = getDb().prepare("SELECT status FROM payments WHERE id = ?").get(paymentId) as { status: string };
    assert.equal(payment.status, "pending");
  });
});
