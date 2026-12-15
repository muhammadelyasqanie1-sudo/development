import { getDb } from "./db";

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: "customer" | "support" | "admin";
  status: "active" | "suspended";
  email_verified_at: number | null;
  twofa_enabled: number;
  twofa_secret: string | null;
  referral_code: string;
  referred_by: string | null;
  locale: string;
  currency: string;
  created_at: number;
  updated_at: number;
};

export function getUserById(id: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as unknown as UserRow | undefined;
}

export function getUserByEmail(email: string): UserRow | undefined {
  return getDb().prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase()) as unknown as UserRow | undefined;
}

export function serializeUser(row: UserRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    emailVerified: Boolean(row.email_verified_at),
    referralCode: row.referral_code,
    locale: row.locale,
  };
}
