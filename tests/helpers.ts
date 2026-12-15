process.env.DATABASE_PATH = ":memory:";
process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";
process.env.APP_ENCRYPTION_KEY = "test-encryption-key-0123456789abcdef";

import { generateReferralCode, hashPassword, uuid } from "../src/lib/security";
import { getDb, resetDbForTests } from "../src/lib/db";

const TEST_HASH = hashPassword("Test-password-1");

export function freshDb() {
  process.env.DATABASE_PATH = ":memory:";
  resetDbForTests();
  return getDb();
}

export type TestUser = { id: string; email: string; role: "customer" | "admin"; referralCode: string };

export function createUser(options: { role?: "customer" | "support" | "admin"; name?: string; email?: string; referredBy?: string | null } = {}): TestUser {
  const db = getDb();
  const id = `usr_${uuid()}`;
  const email = options.email || `user-${uuid().slice(0, 8)}@test.local`;
  const referralCode = generateReferralCode();
  const now = Date.now();
  const role = options.role || "customer";
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, role, status, email_verified_at, referral_code, referred_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
  ).run(id, email, TEST_HASH, options.name || "Test User", role, now, referralCode, options.referredBy || null, now, now);
  db.prepare("INSERT INTO wallets (user_id, balance_minor, currency, updated_at) VALUES (?, 0, 'USD', ?)").run(id, now);
  return { id, email, role: role === "admin" ? "admin" : "customer", referralCode };
}

export function createManualOffer(options: { priceMinor?: number; stock?: number; durationMinutes?: number; providerId?: string } = {}): string {
  const db = getDb();
  const country = db.prepare("SELECT code FROM countries WHERE active = 1 ORDER BY sort_order ASC LIMIT 1").get() as { code: string };
  const service = db.prepare("SELECT slug FROM services WHERE active = 1 ORDER BY popularity DESC LIMIT 1").get() as { slug: string };
  const now = Date.now();
  const id = `off_${uuid()}`;
  db.prepare(
    `INSERT INTO offers (id, country_code, service_slug, provider_id, number_type, duration_minutes, price_minor, cost_minor, currency, status, available_count, limitations, popularity, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'temporary', ?, ?, 0, 'USD', 'active', ?, '', 0, ?, ?)`,
  ).run(id, country.code, service.slug, options.providerId || "manual", options.durationMinutes ?? 60, options.priceMinor ?? 500, options.stock ?? 2, now, now);
  return id;
}
