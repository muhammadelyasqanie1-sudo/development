import type { DatabaseSync } from "node:sqlite";
import { getDb, withTx } from "./db";
import { hashToken, randomToken, uuid } from "./security";

export type AuthTokenType = "verify_email" | "reset_password";

export function createAuthToken(userId: string, type: AuthTokenType, ttlMs: number): string {
  const db = getDb();
  const token = randomToken(32);
  const now = Date.now();
  // Only the newest token for a given purpose should remain valid.
  db.prepare("UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND type = ? AND used_at IS NULL").run(now, userId, type);
  db.prepare(
    "INSERT INTO auth_tokens (id, user_id, type, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(uuid(), userId, type, hashToken(token), now + ttlMs, now);
  return token;
}

export function findValidAuthToken(token: string, type: AuthTokenType): { id: string; userId: string } | null {
  const row = getDb()
    .prepare(
      "SELECT id, user_id FROM auth_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND expires_at > ?",
    )
    .get(hashToken(token), type, Date.now()) as { id: string; user_id: string } | undefined;
  return row ? { id: row.id, userId: row.user_id } : null;
}

export function consumeAuthTokenTx(db: DatabaseSync, token: string, type: AuthTokenType): { id: string; userId: string } | null {
  const row = db
    .prepare(
      "SELECT id, user_id FROM auth_tokens WHERE token_hash = ? AND type = ? AND used_at IS NULL AND expires_at > ?",
    )
    .get(hashToken(token), type, Date.now()) as { id: string; user_id: string } | undefined;
  if (!row) return null;
  const result = db.prepare("UPDATE auth_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL").run(Date.now(), row.id);
  if (Number(result.changes) !== 1) return null;
  return { id: row.id, userId: row.user_id };
}

export function consumeAuthToken(token: string, type: AuthTokenType): { id: string; userId: string } | null {
  return withTx((db) => consumeAuthTokenTx(db, token, type));
}
