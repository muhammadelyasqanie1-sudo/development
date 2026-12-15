/**
 * Create or promote an administrator.
 *
 * Usage:
 *   npm run admin:create -- --email admin@example.com --password "A-strong-pass1" --name "Admin"
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD="A-strong-pass1" npm run admin:create
 *
 * The password is never printed. It must be at least 10 characters and include a letter and a number.
 */
import { generateReferralCode, hashPassword, uuid } from "../src/lib/security";
import { getDb, withTx } from "../src/lib/db";

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  const inline = process.argv.find((value) => value.startsWith(`--${name}=`));
  return inline ? inline.slice(name.length + 3) : undefined;
}

const email = (arg("email") || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = arg("password") || process.env.ADMIN_PASSWORD || "";
const name = (arg("name") || process.env.ADMIN_NAME || "Administrator").trim().slice(0, 80);

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  fail("Provide a valid email with --email or ADMIN_EMAIL.");
}
if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  fail("Password must be at least 10 characters and include a letter and a number. Use --password or ADMIN_PASSWORD.");
}
if (name.length < 2) {
  fail("Name must be at least 2 characters.");
}

const db = getDb();
const now = Date.now();
const existing = db.prepare("SELECT id, email, role FROM users WHERE email = ?").get(email) as
  | { id: string; email: string; role: string }
  | undefined;

if (existing) {
  withTx((tx) => {
    tx.prepare("UPDATE users SET role = 'admin', status = 'active', email_verified_at = COALESCE(email_verified_at, ?), password_hash = ?, name = ?, updated_at = ? WHERE id = ?").run(
      now,
      hashPassword(password),
      name,
      now,
      existing.id,
    );
    tx.prepare("INSERT OR IGNORE INTO wallets (user_id, balance_minor, currency, updated_at) VALUES (?, 0, 'USD', ?)").run(existing.id, now);
    tx.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
  });
  console.log(`Administrator ready: ${email} (existing account promoted; password reset; sessions revoked).`);
} else {
  const id = `usr_${uuid()}`;
  withTx((tx) => {
    let referralCode = generateReferralCode();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (!tx.prepare("SELECT 1 AS x FROM users WHERE referral_code = ?").get(referralCode)) break;
      referralCode = generateReferralCode();
    }
    tx.prepare(
      `INSERT INTO users (id, email, password_hash, name, role, status, email_verified_at, referral_code, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'admin', 'active', ?, ?, ?, ?)`,
    ).run(id, email, hashPassword(password), name, now, referralCode, now, now);
    tx.prepare("INSERT INTO wallets (user_id, balance_minor, currency, updated_at) VALUES (?, 0, 'USD', ?)").run(id, now);
  });
  console.log(`Administrator created: ${email}`);
}

console.log("Sign in at /login. Optional two-factor authentication can be enabled under Dashboard -> Security.");
