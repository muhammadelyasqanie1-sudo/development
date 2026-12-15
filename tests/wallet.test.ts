import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createUser, freshDb } from "./helpers";
import { creditWallet, debitWallet, getWalletBalance, listWalletTransactions } from "../src/lib/wallet";
import { DomainError } from "../src/lib/errors";

describe("wallet ledger", () => {
  beforeEach(() => {
    freshDb();
  });

  it("credits once per unique reference and ignores replays", () => {
    const user = createUser();
    const first = creditWallet({ userId: user.id, amountMinor: 1000, type: "deposit", reference: "deposit:test-1", description: "Test deposit" });
    assert.equal(first.applied, true);
    assert.equal(first.balanceAfterMinor, 1000);

    const replay = creditWallet({ userId: user.id, amountMinor: 1000, type: "deposit", reference: "deposit:test-1", description: "Test deposit" });
    assert.equal(replay.applied, false);
    assert.equal(replay.balanceAfterMinor, 1000);
    assert.equal(getWalletBalance(user.id), 1000);
    assert.equal(listWalletTransactions(user.id).length, 1);
  });

  it("debits correctly and rejects insufficient funds without changing the balance", () => {
    const user = createUser();
    creditWallet({ userId: user.id, amountMinor: 1000, type: "deposit", reference: "deposit:test-2", description: "Test deposit" });

    const debit = debitWallet({ userId: user.id, amountMinor: 300, type: "purchase", reference: "order_purchase:test-1", description: "Test purchase" });
    assert.equal(debit.applied, true);
    assert.equal(debit.balanceAfterMinor, 700);

    assert.throws(
      () => debitWallet({ userId: user.id, amountMinor: 800, type: "purchase", reference: "order_purchase:test-2", description: "Too large" }),
      (error: unknown) => error instanceof DomainError && error.code === "INSUFFICIENT_FUNDS",
    );
    assert.equal(getWalletBalance(user.id), 700);

    const rows = listWalletTransactions(user.id);
    assert.equal(rows.length, 2);
    const firstRow = rows.find((row) => row.reference === "order_purchase:test-1");
    assert.equal(firstRow?.balance_after_minor, 700);
    assert.equal(firstRow?.direction, "debit");
  });

  it("replaying a debit reference never debits twice", () => {
    const user = createUser();
    creditWallet({ userId: user.id, amountMinor: 1000, type: "deposit", reference: "deposit:test-3", description: "Test deposit" });
    debitWallet({ userId: user.id, amountMinor: 400, type: "purchase", reference: "order_purchase:test-3", description: "Test purchase" });
    const replay = debitWallet({ userId: user.id, amountMinor: 400, type: "purchase", reference: "order_purchase:test-3", description: "Test purchase" });
    assert.equal(replay.applied, false);
    assert.equal(getWalletBalance(user.id), 600);
  });
});
