import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createManualOffer, createUser, freshDb } from "./helpers";
import { getDb } from "../src/lib/db";
import { DomainError } from "../src/lib/errors";
import { uuid } from "../src/lib/security";
import { creditWallet, getWalletBalance } from "../src/lib/wallet";
import { createOrder, getOrderDetail } from "../src/lib/orders";
import { manualProvider } from "../src/lib/providers/manual";

describe("provider failure handling", () => {
  beforeEach(() => {
    freshDb();
  });

  it("refunds the wallet automatically and restores stock when reservation throws", async () => {
    const customer = createUser();
    creditWallet({ userId: customer.id, amountMinor: 1000, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 1 });

    // Simulate a provider that fails after the wallet debit (for example a timeout or rejection).
    const originalReserve = manualProvider.reserve;
    manualProvider.reserve = async () => {
      throw new DomainError("NO_INVENTORY", "Simulated provider outage.");
    };

    try {
      const result = await createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-provider-fail-1" });
      assert.equal(result.order.status, "failed");
      assert.equal(result.failureMessage, "Simulated provider outage.");
      assert.equal(getWalletBalance(customer.id), 1000);
      assert.equal((getDb().prepare("SELECT available_count FROM offers WHERE id = ?").get(offerId) as { available_count: number }).available_count, 1);

      const detail = getOrderDetail(result.order.id, { id: customer.id, role: "customer" });
      assert.equal(detail?.status, "failed");
      assert.equal(detail?.canRefund, false);
      assert.equal(detail?.failureReason, "Simulated provider outage.");

      const refundRow = getDb().prepare("SELECT direction, amount_minor, reference FROM wallet_transactions WHERE order_id = ? AND type = 'refund'").get(result.order.id) as
        | { direction: string; amount_minor: number; reference: string }
        | undefined;
      assert.ok(refundRow);
      assert.equal(refundRow.direction, "credit");
      assert.equal(refundRow.amount_minor, 500);
      assert.equal(refundRow.reference, `order_refund:${result.order.id}`);
    } finally {
      manualProvider.reserve = originalReserve;
    }
  });

  it("does not debit when the wallet balance is insufficient", async () => {
    const customer = createUser();
    creditWallet({ userId: customer.id, amountMinor: 200, type: "deposit", reference: `deposit:${uuid()}`, description: "Seed funds" });
    const offerId = createManualOffer({ priceMinor: 500, stock: 1 });

    await assert.rejects(
      () => createOrder({ userId: customer.id, offerId, idempotencyKey: "idem-key-insufficient-1" }),
      (error: unknown) => error instanceof DomainError && error.code === "INSUFFICIENT_FUNDS",
    );
    assert.equal(getWalletBalance(customer.id), 200);
    assert.equal((getDb().prepare("SELECT available_count FROM offers WHERE id = ?").get(offerId) as { available_count: number }).available_count, 1);
    assert.equal((getDb().prepare("SELECT COUNT(*) AS n FROM orders").get() as { n: number }).n, 0);
  });
});
