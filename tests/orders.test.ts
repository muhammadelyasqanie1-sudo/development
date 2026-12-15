import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createManualOffer, createUser, freshDb } from "./helpers";
import { getDb } from "../src/lib/db";
import { DomainError } from "../src/lib/errors";
import { uuid } from "../src/lib/security";
import { creditWallet, getWalletBalance } from "../src/lib/wallet";
import {
  addManualMessage,
  adminCompleteOrder,
  adminFailAndRefundOrder,
  assignNumberToOrder,
  cancelOrderByUser,
  createOrder,
  decideRefund,
  getOrderDetail,
  orderRow,
  requestRefund,
} from "../src/lib/orders";

function stockOf(offerId: string): number {
  return (getDb().prepare("SELECT available_count FROM offers WHERE id = ?").get(offerId) as { available_count: number }).available_count;
}

describe("order lifecycle with manual fulfilment", () => {
  beforeEach(() => {
    freshDb();
  });

  it("creates an order, is idempotent on replay, assigns a number, and exposes data by role", async () => {
    const customer = createUser({ name: "Customer One" });
    const admin = createUser({ name: "Admin One", role: "admin" });
    const staff = createUser({ name: "Support One", role: "support" });
    creditWallet({ userId: customer.id, amountMinor: 1000, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 2 });

    const created = await createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-0001", expectedPriceMinor: 500 });
    assert.equal(created.replayed, false);
    assert.equal(created.order.status, "waiting_provider");
    assert.equal(getWalletBalance(customer.id), 500);
    assert.equal(stockOf(offerId), 1);

    const replay = await createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-0001", expectedPriceMinor: 500 });
    assert.equal(replay.replayed, true);
    assert.equal(replay.order.id, created.order.id);
    assert.equal(getWalletBalance(customer.id), 500);
    assert.equal(stockOf(offerId), 1);
    assert.equal((getDb().prepare("SELECT COUNT(*) AS n FROM orders").get() as { n: number }).n, 1);

    // Staff sees a masked number and no messages; owner sees the full number.
    assignNumberToOrder(created.order.id, admin.id, "+1 202 555 0123", "verified with provider");
    addManualMessage(created.order.id, admin.id, { sender: "WhatsApp", body: "Your verification code is 482913. Do not share it." });

    const ownerView = getOrderDetail(created.order.id, { id: customer.id, role: "customer" });
    assert.ok(ownerView);
    assert.equal(ownerView.status, "active");
    assert.equal(ownerView.phoneNumber, "+12025550123");
    assert.equal(ownerView.messages.length, 1);
    assert.equal(ownerView.messages[0].code, "482913");
    assert.ok(ownerView.expiresAt && ownerView.expiresAt > Date.now());

    const staffView = getOrderDetail(created.order.id, { id: staff.id, role: "support" });
    assert.ok(staffView);
    assert.ok(staffView.phoneNumber && staffView.phoneNumber.includes("•") && !staffView.phoneNumber.includes("2025550123"));
    assert.equal(staffView.messages.length, 0);
    assert.equal(staffView.messageCount, 1);

    const strangerView = getOrderDetail(created.order.id, { id: createUser().id, role: "customer" });
    assert.equal(strangerView, null);
  });

  it("rejects a price change and an expected-price mismatch without debiting", async () => {
    const customer = createUser();
    creditWallet({ userId: customer.id, amountMinor: 1000, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 1 });

    await assert.rejects(
      () => createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-price-1", expectedPriceMinor: 400 }),
      (error: unknown) => error instanceof DomainError && error.code === "PRICE_CHANGED",
    );
    assert.equal(getWalletBalance(customer.id), 1000);
    assert.equal(stockOf(offerId), 1);

    // Insufficient funds leaves stock and orders untouched.
    const poor = createUser();
    await assert.rejects(
      () => createOrder({ userId: poor.id, offerId, idempotencyKey: "idem-key-poor-1", expectedPriceMinor: 500 }),
      (error: unknown) => error instanceof DomainError && error.code === "INSUFFICIENT_FUNDS",
    );
    assert.equal(stockOf(offerId), 1);
    assert.equal((getDb().prepare("SELECT COUNT(*) AS n FROM orders").get() as { n: number }).n, 0);
  });

  it("cancels a waiting order with a full wallet refund and stock restore", async () => {
    const customer = createUser();
    creditWallet({ userId: customer.id, amountMinor: 1000, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 1 });
    const created = await createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-cancel-1" });
    assert.equal(getWalletBalance(customer.id), 500);
    assert.equal(stockOf(offerId), 0);

    const cancelled = await cancelOrderByUser(created.order.id, customer.id);
    assert.equal(cancelled.status, "cancelled");
    assert.equal(getWalletBalance(customer.id), 1000);
    assert.equal(stockOf(offerId), 1);

    const detail = getOrderDetail(created.order.id, { id: customer.id, role: "customer" });
    assert.equal(detail?.canRefund, false);
    assert.equal(detail?.canCancel, false);
  });

  it("handles a refund request: approve credits the wallet, reject restores the order", async () => {
    const customer = createUser();
    const admin = createUser({ role: "admin" });
    creditWallet({ userId: customer.id, amountMinor: 1000, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 5 });

    const first = await createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-refund-1" });
    assignNumberToOrder(first.order.id, admin.id, "+12025550100");
    requestRefund(first.order.id, customer.id, "The service did not accept the number.");
    let detail = getOrderDetail(first.order.id, { id: customer.id, role: "customer" });
    assert.equal(detail?.status, "refund_pending");
    assert.equal(detail?.refund?.status, "requested");
    assert.equal(getWalletBalance(customer.id), 500);

    // Rejection restores the previous status.
    await decideRefund(detail!.refund!.id, "reject", admin.id, "Number was delivered as described.");
    detail = getOrderDetail(first.order.id, { id: customer.id, role: "customer" });
    assert.equal(detail?.status, "active");
    assert.equal(detail?.refund?.status, "rejected");
    assert.equal(getWalletBalance(customer.id), 500);

    // A second request can be approved and credits the wallet exactly once.
    requestRefund(first.order.id, customer.id, "Provider released the number early.");
    detail = getOrderDetail(first.order.id, { id: customer.id, role: "customer" });
    await decideRefund(detail!.refund!.id, "approve", admin.id, "Approved after checking the provider.");
    detail = getOrderDetail(first.order.id, { id: customer.id, role: "customer" });
    assert.equal(detail?.status, "refunded");
    assert.equal(detail?.refund?.status, "completed");
    assert.equal(getWalletBalance(customer.id), 1000);

    await assert.rejects(
      () => decideRefund(detail!.refund!.id, "approve", admin.id),
      (error: unknown) => error instanceof DomainError && error.code === "REFUND_ALREADY_HANDLED",
    );
    assert.equal(getWalletBalance(customer.id), 1000);
  });

  it("fails a waiting order from admin with refund and completes an active order", async () => {
    const customer = createUser();
    const admin = createUser({ role: "admin" });
    creditWallet({ userId: customer.id, amountMinor: 2000, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 3 });

    const failedOrder = await createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-fail-1" });
    assert.equal(stockOf(offerId), 2);
    adminFailAndRefundOrder(failedOrder.order.id, admin.id, "Provider has no stock.");
    assert.equal(orderRow(failedOrder.order.id)?.status, "failed");
    // 2000 seed - 500 purchase + 500 automatic refund = 2000.
    assert.equal(getWalletBalance(customer.id), 2000);
    assert.equal(stockOf(offerId), 3);

    const goodOrder = await createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-complete-1" });
    assert.equal(getWalletBalance(customer.id), 1500);
    assignNumberToOrder(goodOrder.order.id, admin.id, "+12025550199");
    await adminCompleteOrder(goodOrder.order.id, admin.id, "Customer finished early.");
    assert.equal(orderRow(goodOrder.order.id)?.status, "completed");
    const detail = getOrderDetail(goodOrder.order.id, { id: customer.id, role: "customer" });
    assert.equal(detail?.canReview, true);
    assert.equal(detail?.status, "completed");
  });

  it("qualifies a referral once on the first paid activation", async () => {
    const referrer = createUser({ name: "Referrer" });
    const referred = createUser({ name: "Referred" });
    const admin = createUser({ role: "admin" });
    const db = getDb();
    const now = Date.now();
    db.prepare("UPDATE users SET referred_by = ? WHERE id = ?").run(referrer.id, referred.id);
    db.prepare("INSERT INTO referrals (id, referrer_id, referred_user_id, status, created_at) VALUES (?, ?, ?, 'pending', ?)").run(`ref_${uuid()}`, referrer.id, referred.id, now);
    creditWallet({ userId: referred.id, amountMinor: 2000, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 3 });

    const first = await createOrder({ userId: referred.id, offerId, idempotencyKey: "idem-key-ref-1" });
    // Still pending until the number is activated.
    assert.equal((db.prepare("SELECT status FROM referrals WHERE referred_user_id = ?").get(referred.id) as { status: string }).status, "pending");
    assignNumberToOrder(first.order.id, admin.id, "+12025550111");
    assert.equal(getWalletBalance(referrer.id), 100);
    assert.equal((db.prepare("SELECT status FROM referrals WHERE referred_user_id = ?").get(referred.id) as { status: string }).status, "rewarded");

    const second = await createOrder({ userId: referred.id, offerId, idempotencyKey: "idem-key-ref-2" });
    assignNumberToOrder(second.order.id, admin.id, "+12025550112");
    assert.equal(getWalletBalance(referrer.id), 100);
  });
});
