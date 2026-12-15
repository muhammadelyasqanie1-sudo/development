import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getDb } from "./db";
import { hashToken, randomToken, safeEqual } from "./security";

export const SESSION_COOKIE = "vantel_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type UserRole = "customer" | "support" | "admin";

export type SessionUser = { id: string; email: string; name: string; role: UserRole; status: "active" | "suspended"; emailVerifiedAt: number | null; twofaEnabled: boolean; referralCode: string; referredBy: string | null; locale: string; currency: string; createdAt: number; sessionId: string; csrfToken: string; sessionExpiresAt: number };

type SessionRow = { session_id: string; csrf_token: string; expires_at: number; user_id: string; email: string; name: string; role: UserRole; status: "active" | "suspended"; email_verified_at: number | null; twofa_enabled: number; referral_code: string; referred_by: string | null; locale: string; currency: string; created_at: number };

function mapSession(row: SessionRow): SessionUser {
  return { id: row.user_id, email: row.email, name: row.name, role: row.role, status: row.status, emailVerifiedAt: row.email_verified_at, twofaEnabled: Boolean(row.twofa_enabled), referralCode: row.referral_code, referredBy: row.referred_by, locale: row.locale, currency: row.currency, createdAt: row.created_at, sessionId: row.session_id, csrfToken: row.csrf_token, sessionExpiresAt: row.expires_at };
}

export async function getSession(): Promise<SessionUser | null> { const store = await cookies(); const token = store.get(SESSION_COOKIE)?.value; if (!token) return null; return getSessionByToken(token); }

export function getSessionByToken(token: string): SessionUser | null { if (!token || token.length < 20) return null; const db = getDb(); const now = Date.now(); const row = db.prepare(`SELECT s.id AS session_id, s.csrf_token, s.expires_at, u.id AS user_id, u.email, u.name, u.role, u.status, u.email_verified_at, u.twofa_enabled, u.referral_code, u.referred_by, u.locale, u.currency, u.created_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`).get(hashToken(token), now) as SessionRow | undefined; if (!row) return null; if (row.status !== "active") return null; return mapSession(row); }

export function createSessionForUser(userId: string, meta: { ip?: string | null; userAgent?: string | null } = {}): { token: string; csrfToken: string; expiresAt: number } { const db = getDb(); const token = randomToken(32); const csrfToken = randomToken(24); const expiresAt = Date.now() + SESSION_TTL_MS; const now = Date.now(); db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now); db.prepare("DELETE FROM sessions WHERE user_id = ? AND id NOT IN (SELECT id FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 9)").run(userId, userId); db.prepare(`INSERT INTO sessions (id, user_id, token_hash, csrf_token, expires_at, created_at, last_seen_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(randomToken(12), userId, hashToken(token), csrfToken, expiresAt, now, now, meta.ip || null, (meta.userAgent || "").slice(0, 300) || null); return { token, csrfToken, expiresAt }; }

export function sessionCookieOptions(expiresAt: number) { return { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", expires: new Date(expiresAt) }; }

export async function destroyCurrentSession(): Promise<void> { const store = await cookies(); const token = store.get(SESSION_COOKIE)?.value; if (token) getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token)); store.set(SESSION_COOKIE, "", { ...sessionCookieOptions(Date.now() - 1000), maxAge: 0 }); }

export function isValidCsrf(request: NextRequest | Request, session: SessionUser): boolean { const header = request.headers.get("x-csrf-token") || ""; return header.length > 0 && safeEqual(header, session.csrfToken); }

export async function requirePageUser(nextPath = "/dashboard"): Promise<SessionUser> { const session = await getSession(); if (!session) redirect(`/login?next=${encodeURIComponent(nextPath)}`); return session; }

export async function requirePageStaff(nextPath = "/admin"): Promise<SessionUser> { const session = await requirePageUser(nextPath); if (session.role !== "admin" && session.role !== "support") redirect("/dashboard"); return session; }

export async function requirePageAdmin(nextPath = "/admin"): Promise<SessionUser> { const session = await requirePageUser(nextPath); if (session.role !== "admin") redirect("/dashboard"); return session; }

export async function getCookieLocale(): Promise<string> { const store = await cookies(); const value = store.get("vantel_locale")?.value || "en"; return ["en", "fa", "prs", "ps", "ar"].includes(value) ? value : "en"; }
