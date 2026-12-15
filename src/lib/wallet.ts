import type { DatabaseSync } from "node:sqlite";
import { getDb, withTx } from "./db";
import { DomainError } from "./errors";
import { uuid } from "./security";

export type LedgerType = "deposit" | "purchase" | "refund" | "referral_reward" | "adjustment";

export type LedgerInput = {
  userId: string;
  amountMinor: number;
  type: LedgerType;
  reference: string;
  description: string;
  orderId?: string | null;
  paymentId?: string | null;
  refundId?: string | null;
  createdBy?: string | null;
  metadata?: Record<string, unknown>;
};

export type LedgerResult = { applied: boolean; balanceAfterMinor: number; transactionId: string | null };

function assertAmount(amountMinor: number) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new DomainError("INVALID_AMOUNT", "Amount must be a positive whole number of minor units.");
  }
}

export function ensureWalletTx(db: DatabaseSync, userId: string) {
  db.prepare("INSERT OR IGNORE INTO wallets (user_id, balance_minor, currency, updated_at) VALUES (?, 0, 'USD', ?)").run(
    userId,
    Date.now(),
  );
}

function existingTransaction(db: DatabaseSync, reference: string): LedgerResult | null {
  const row = db.prepare("SELECT id, balance_after_minor FROM wallet_transactions WHERE reference = ?").get(reference) as
    | { id: string; balance_after_minor: number }
    | undefined;
  if (!row) return null;
  return { applied: false, balanceAfterMinor: row.balance_after_minor, transactionId: row.id };
}

export function creditWalletTx(db: DatabaseSync, input: LedgerInput): LedgerResult {
  assertAmount(input.amountMinor);
  const existing = existingTransaction(db, input.reference);
  if (existing) return existing;
  ensureWalletTx(db, input.userId);
  const now = Date.now();
  db.prepare("UPDATE wallets SET balance_minor = balance_minor + ?, updated_at = ? WHERE user_id = ?").run(
    input.amountMinor,
    now,
    input.userId,
  );
  const wallet = db.prepare("SELECT balance_minor FROM wallets WHERE user_id = ?").get(input.userId) as {
    balance_minor: number;
  };
  const id = uuid();
  db.prepare(
    `INSERT INTO wallet_transactions
      (id, user_id, type, direction, amount_minor, balance_after_minor, currency, reference, description, order_id, payment_id, refund_id, created_by, metadata_json, created_at)
     VALUES (?, ?, ?, 'credit', ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.userId,
    input.type,
    input.amountMinor,
    wallet.balance_minor,
    input.reference,
    input.description,
    input.orderId || null,
    input.paymentId || null,
    input.refundId || null,
    input.createdBy || null,
    JSON.stringify(input.metadata || {}),
    now,
  );
  return { applied: true, balanceAfterMinor: wallet.balance_minor, transactionId: id };
}

export function debitWalletTx(db: DatabaseSync, input: LedgerInput): LedgerResult {
  assertAmount(input.amountMinor);
  const existing = existingTransaction(db, input.reference);
  if (existing) return existing;
  ensureWalletTx(db, input.userId);
  const wallet = db.prepare("SELECT balance_minor FROM wallets WHERE user_id = ?").get(input.userId) as {
    balance_minor: number;
  };
  if (wallet.balance_minor < input.amountMinor) {
    throw new DomainError("INSUFFICIENT_FUNDS", "Your wallet balance is too low for this purchase.", 402);
  }
  const now = Date.now();
  db.prepare("UPDATE wallets SET balance_minor = balance_minor - ?, updated_at = ? WHERE user_id = ?").run(
    input.amountMinor,
    now,
    input.userId,
  );
  const after = wallet.balance_minor - input.amountMinor;
  const id = uuid();
  db.prepare(
    `INSERT INTO wallet_transactions
      (id, user_id, type, direction, amount_minor, balance_after_minor, currency, reference, description, order_id, payment_id, refund_id, created_by, metadata_json, created_at)
     VALUES (?, ?, ?, 'debit', ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.userId,
    input.type,
    input.amountMinor,
    after,
    input.reference,
    input.description,
    input.orderId || null,
    input.paymentId || null,
    input.refundId || null,
    input.createdBy || null,
    JSON.stringify(input.metadata || {}),
    now,
  );
  return { applied: true, balanceAfterMinor: after, transactionId: id };
}

export function creditWallet(input: LedgerInput): LedgerResult {
  return withTx((db) => creditWalletTx(db, input));
}

export function debitWallet(input: LedgerInput): LedgerResult {
  return withTx((db) => debitWalletTx(db, input));
}

export function getWalletBalance(userId: string): number {
  const row = getDb().prepare("SELECT balance_minor FROM wallets WHERE user_id = ?").get(userId) as
    | { balance_minor: number }
    | undefined;
  return row?.balance_minor ?? 0;
}

export function listWalletTransactions(userId: string, limit = 100): Record<string, unknown>[] {
  return getDb()
    .prepare(
      `SELECT id, type, direction, amount_minor, balance_after_minor, currency, reference, description, order_id, payment_id, refund_id, created_at
       FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
    )
    .all(userId, limit) as Record<string, unknown>[];
}
