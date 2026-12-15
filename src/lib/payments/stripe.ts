import { createHmac, timingSafeEqual } from "node:crypto";
import { getDb, withTx } from "../db";
import { DomainError } from "../errors";
import { uuid } from "../security";
import { creditWalletTx } from "../wallet";

export type PaymentRow = {
  id: string;
  user_id: string;
  provider: string;
  provider_payment_id: string | null;
  amount_minor: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "expired" | "refunded";
  checkout_url: string | null;
  idempotency_key: string;
  created_at: number;
  paid_at: number | null;
  failed_at: number | null;
  metadata_json: string;
};

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function isStripeKeyPresent(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

function stripeSecret(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new DomainError("PAYMENTS_NOT_CONFIGURED", "Card payments are not configured.", 503);
  return key;
}

async function stripeRequest(
  path: string,
  options: { method?: "GET" | "POST"; params?: URLSearchParams } = {},
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(`https://api.stripe.com/v1${path}`, {
      method: options.method || "GET",
      headers: {
        Authorization: `Bearer ${stripeSecret()}`,
        ...(options.params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
        Accept: "application/json",
      },
      body: options.params,
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch {
    throw new DomainError("PAYMENT_PROVIDER_UNAVAILABLE", "Stripe could not be reached. Try again shortly.", 503);
  }
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const err = data?.error as { message?: string } | undefined;
    throw new DomainError("PAYMENT_PROVIDER_ERROR", err?.message || `Stripe rejected the request (HTTP ${response.status}).`, 502);
  }
  return data || {};
}

export function paymentRow(id: string): PaymentRow | undefined {
  return getDb().prepare("SELECT * FROM payments WHERE id = ?").get(id) as unknown as PaymentRow | undefined;
}

export function serializePayment(row: PaymentRow) {
  return {
    id: row.id,
    provider: row.provider,
    providerPaymentId: row.provider_payment_id,
    amountMinor: row.amount_minor,
    currency: row.currency,
    status: row.status,
    checkoutUrl: row.status === "pending" ? row.checkout_url : null,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    failedAt: row.failed_at,
  };
}

export async function createDeposit(input: {
  userId: string;
  amountMinor: number;
  idempotencyKey: string;
  baseUrl: string;
}): Promise<{ payment: PaymentRow; replayed: boolean }> {
  if (!isStripeConfigured()) {
    throw new DomainError(
      "PAYMENTS_NOT_CONFIGURED",
      "Card deposits are not available yet. Stripe keys and a webhook secret must be configured by an administrator.",
      503,
    );
  }
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM payments WHERE user_id = ? AND idempotency_key = ?")
    .get(input.userId, input.idempotencyKey) as unknown as PaymentRow | undefined;
  if (existing && (existing.checkout_url || existing.status !== "pending")) {
    return { payment: existing, replayed: true };
  }

  let payment: PaymentRow;
  if (existing) {
    payment = existing;
  } else {
    const paymentId = `pay_${uuid()}`;
    const now = Date.now();
    withTx((tx) => {
      tx.prepare(
        `INSERT INTO payments (id, user_id, provider, amount_minor, currency, status, idempotency_key, created_at)
         VALUES (?, ?, 'stripe', ?, 'USD', 'pending', ?, ?)`,
      ).run(paymentId, input.userId, input.amountMinor, input.idempotencyKey, now);
    });
    payment = paymentRow(paymentId) as PaymentRow;
  }

  try {
    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", `${input.baseUrl}/dashboard/wallet?payment=${encodeURIComponent(payment.id)}`);
    params.set("cancel_url", `${input.baseUrl}/dashboard/wallet?canceled=1`);
    params.set("client_reference_id", payment.id);
    params.set("metadata[payment_id]", payment.id);
    params.set("metadata[user_id]", payment.user_id);
    params.set("line_items[0][quantity]", "1");
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][unit_amount]", String(payment.amount_minor));
    params.set("line_items[0][price_data][product_data][name]", "Vantel wallet credit");
    const session = await stripeRequest("/checkout/sessions", { method: "POST", params });
    const sessionId = String(session.id || "");
    const url = String(session.url || "");
    if (!sessionId || !url) throw new DomainError("PAYMENT_PROVIDER_ERROR", "Stripe did not return a checkout page.", 502);
    db.prepare("UPDATE payments SET provider_payment_id = ?, checkout_url = ? WHERE id = ?").run(sessionId, url, payment.id);
    return { payment: paymentRow(payment.id) as PaymentRow, replayed: false };
  } catch (error) {
    db.prepare("UPDATE payments SET status = 'failed', failed_at = ? WHERE id = ? AND status = 'pending'").run(Date.now(), payment.id);
    throw error;
  }
}

export function markPaymentPaid(paymentId: string, providerPaymentId?: string | null): PaymentRow {
  return withTx((tx) => {
    const row = tx.prepare("SELECT * FROM payments WHERE id = ?").get(paymentId) as unknown as PaymentRow | undefined;
    if (!row) throw new DomainError("PAYMENT_NOT_FOUND", "Payment was not found.", 404);
    if (row.status === "paid" || row.status === "refunded") return row;
    const now = Date.now();
    tx.prepare(
      "UPDATE payments SET status = 'paid', paid_at = ?, failed_at = NULL, provider_payment_id = COALESCE(?, provider_payment_id) WHERE id = ?",
    ).run(now, providerPaymentId || null, paymentId);
    creditWalletTx(tx, {
      userId: row.user_id,
      amountMinor: row.amount_minor,
      type: "deposit",
      reference: `deposit:${paymentId}`,
      description: `Wallet deposit ${paymentId}`,
      paymentId,
      metadata: { provider: row.provider, amountMinor: row.amount_minor },
    });
    tx.prepare("INSERT INTO notifications (id, user_id, title, body, type, link, created_at) VALUES (?, ?, ?, ?, 'success', ?, ?)").run(
      uuid(),
      row.user_id,
      "Wallet credited",
      `$${(row.amount_minor / 100).toFixed(2)} was added to your wallet after Stripe confirmed the payment.`,
      "/dashboard/wallet",
      now,
    );
    return paymentRow(paymentId) as PaymentRow;
  });
}

function markPaymentNotPaid(paymentId: string, status: "failed" | "expired"): void {
  getDb()
    .prepare("UPDATE payments SET status = ?, failed_at = ? WHERE id = ? AND status = 'pending'")
    .run(status, Date.now(), paymentId);
}

export function verifyStripeSignature(payload: string, signatureHeader: string | null, secret: string, toleranceSec = 300): boolean {
  if (!signatureHeader) return false;
  const parts = signatureHeader.split(",").map((part) => part.trim().split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value).filter(Boolean);
  if (!timestamp || signatures.length === 0) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > toleranceSec) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  return signatures.some((sig) => {
    const left = Buffer.from(sig);
    const right = Buffer.from(expected);
    return left.length === right.length && timingSafeEqual(left, right);
  });
}

function safeEventSummary(event: Record<string, unknown>, session: Record<string, unknown>) {
  return JSON.stringify({
    id: event.id,
    type: event.type,
    created: event.created,
    session: {
      id: session.id,
      payment_status: session.payment_status,
      status: session.status,
      amount_total: session.amount_total,
      currency: session.currency,
      client_reference_id: session.client_reference_id,
      metadata: session.metadata,
    },
  });
}

export async function handleStripeWebhook(rawPayload: string, signatureHeader: string | null): Promise<{ status: number; body: Record<string, unknown> }> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const db = getDb();
  const valid = Boolean(secret && verifyStripeSignature(rawPayload, signatureHeader, secret));
  if (!valid) {
    try {
      db.prepare(
        "INSERT OR IGNORE INTO payment_events (id, provider, event_id, event_type, signature_valid, payload_json, created_at) VALUES (?, 'stripe', ?, 'invalid_signature', 0, ?, ?)",
      ).run(uuid(), `invalid:${uuid()}`, rawPayload.slice(0, 2000), Date.now());
    } catch {
      // Logging must never turn a bad signature into a success.
    }
    return { status: 400, body: { error: "Invalid Stripe signature." } };
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(rawPayload) as Record<string, unknown>;
  } catch {
    return { status: 400, body: { error: "Invalid JSON." } };
  }
  const eventId = String(event.id || "");
  const eventType = String(event.type || "");
  if (!eventId) return { status: 400, body: { error: "Missing event id." } };

  const already = db.prepare("SELECT id FROM payment_events WHERE event_id = ?").get(eventId);
  if (already) return { status: 200, body: { received: true, duplicate: true } };

  const data = (event.data as { object?: Record<string, unknown> } | undefined)?.object || {};
  const sessionId = String(data.id || "");
  const metadata = (data.metadata as Record<string, unknown> | undefined) || {};
  const paymentId = String(metadata.payment_id || data.client_reference_id || "");

  try {
    if (eventType === "checkout.session.completed") {
      if (data.payment_status === "paid" && paymentId) markPaymentPaid(paymentId, sessionId);
    } else if (eventType === "checkout.session.async_payment_succeeded") {
      if (paymentId) markPaymentPaid(paymentId, sessionId);
    } else if (eventType === "checkout.session.async_payment_failed") {
      if (paymentId) markPaymentNotPaid(paymentId, "failed");
    } else if (eventType === "checkout.session.expired") {
      if (paymentId) markPaymentNotPaid(paymentId, "expired");
    }

    db.prepare(
      `INSERT OR IGNORE INTO payment_events (id, provider, event_id, event_type, payment_id, signature_valid, payload_json, processed_at, created_at)
       VALUES (?, 'stripe', ?, ?, ?, 1, ?, ?, ?)`,
    ).run(uuid(), eventId, eventType, paymentId || null, safeEventSummary(event, data), Date.now(), Date.now());
    return { status: 200, body: { received: true } };
  } catch (error) {
    console.error("Stripe webhook processing failed:", error);
    return { status: 500, body: { error: "Webhook processing failed. Stripe will retry." } };
  }
}

export async function reconcilePayment(paymentId: string, userId: string): Promise<PaymentRow> {
  const row = paymentRow(paymentId);
  if (!row || row.user_id !== userId) throw new DomainError("PAYMENT_NOT_FOUND", "Payment was not found.", 404);
  if (row.status === "paid") return row;
  if (!row.provider_payment_id || !isStripeKeyPresent()) return row;
  const session = await stripeRequest(`/checkout/sessions/${encodeURIComponent(row.provider_payment_id)}`);
  if (session.payment_status === "paid") return markPaymentPaid(row.id, String(session.id || ""));
  if (session.status === "expired") {
    markPaymentNotPaid(row.id, "expired");
    return paymentRow(paymentId) as PaymentRow;
  }
  return paymentRow(paymentId) as PaymentRow;
}

export function listPaymentsForUser(userId: string, limit = 50): PaymentRow[] {
  return getDb()
    .prepare("SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .all(userId, limit) as unknown as PaymentRow[];
}
