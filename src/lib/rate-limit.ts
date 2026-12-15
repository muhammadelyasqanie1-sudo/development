import { getDb } from "./db";

export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSec: number };

/**
 * Fixed-window limiter backed by SQLite so limits survive restarts and work across
 * multiple server processes that share the same database file.
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const db = getDb();
  const now = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?").get(key) as
      | { count: number; reset_at: number }
      | undefined;
    let count: number;
    let resetAt: number;
    if (!row || row.reset_at <= now) {
      count = 1;
      resetAt = now + windowMs;
      db.prepare(
        `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
      ).run(key, resetAt);
    } else if (row.count >= limit) {
      db.exec("COMMIT");
      return { allowed: false, remaining: 0, retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)) };
    } else {
      count = row.count + 1;
      resetAt = row.reset_at;
      db.prepare("UPDATE rate_limits SET count = ? WHERE key = ?").run(count, key);
    }
    // Occasional cleanup of expired windows.
    if (Math.random() < 0.02) db.prepare("DELETE FROM rate_limits WHERE reset_at < ?").run(now - 86_400_000);
    db.exec("COMMIT");
    return { allowed: true, remaining: Math.max(0, limit - count), retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
