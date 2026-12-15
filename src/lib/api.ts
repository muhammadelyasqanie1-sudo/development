import { NextResponse, type NextRequest } from "next/server";
import type { ZodType } from "zod";
import { getSession, isValidCsrf, type SessionUser, type UserRole } from "./auth";
import { getSetting } from "./db";
import { DomainError } from "./errors";

export type FieldIssue = { path: string; message: string };

export function jsonOk<T>(data: T, status = 200): NextResponse { return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } }); }

export function jsonError(code: string, message: string, status = 400, extra?: Record<string, unknown>): NextResponse { return NextResponse.json({ error: { code, message, ...(extra || {}) } }, { status, headers: { "Cache-Control": "no-store" } }); }

export function getClientIp(request: Request): string { const forwarded = request.headers.get("x-forwarded-for"); if (forwarded) return forwarded.split(",")[0].trim().slice(0, 100); return (request.headers.get("x-real-ip") || "local").slice(0, 100); }

function isPrivateHost(host: string): boolean { let hostname: string; try { hostname = new URL(`http://${host}`).hostname.toLowerCase(); } catch { return false; } if (hostname === "localhost" || hostname === "[::1]" || hostname === "::1") return true; if (hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal")) return true; if (/^127\./.test(hostname) || /^10\./.test(hostname) || /^192\.168\./.test(hostname) || /^169\.254\./.test(hostname)) return true; return /^172\.(1[6-9]|2\d|3[01])\./.test(hostname); }

export function hasValidOrigin(request: Request): boolean { const origin = request.headers.get("origin"); if (!origin) return true; try { const originHost = new URL(origin).host.toLowerCase(); const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").split(",")[0].trim().toLowerCase(); if (originHost === host) return true; if (request.headers.get("sec-fetch-site") === "same-origin" && isPrivateHost(host)) return true; return false; } catch { return false; } }

export function guardOrigin(request: Request): NextResponse | null { if (!hasValidOrigin(request)) return jsonError("INVALID_ORIGIN", "Request origin is not allowed.", 403); return null; }

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<{ data: T; error: null } | { data: null; error: NextResponse }> { let raw: unknown; try { raw = await request.json(); } catch { return { data: null, error: jsonError("INVALID_JSON", "Request body must be valid JSON.", 400) }; } const parsed = schema.safeParse(raw); if (!parsed.success) { const issues: FieldIssue[] = parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })); return { data: null, error: jsonError("VALIDATION_ERROR", issues[0]?.message || "Check the submitted fields.", 422, { issues }) }; } return { data: parsed.data, error: null }; }

type RequireOptions = { csrf?: boolean; roles?: UserRole[] };

export async function requireApiUser(request: NextRequest | Request, options: RequireOptions = {}): Promise<{ session: SessionUser; error: null } | { session: null; error: NextResponse }> { const originError = guardOrigin(request); if (originError) return { session: null, error: originError }; const session = await getSession(); if (!session) return { session: null, error: jsonError("UNAUTHENTICATED", "Sign in to continue.", 401) }; const method = request.method.toUpperCase(); if (options.csrf !== false && !["GET", "HEAD", "OPTIONS"].includes(method)) { if (!isValidCsrf(request, session)) return { session: null, error: jsonError("INVALID_CSRF", "Security token is missing or expired. Refresh the page.", 403) }; } if (options.roles && !options.roles.includes(session.role)) return { session: null, error: jsonError("FORBIDDEN", "You do not have access to this action.", 403) }; if (getSetting("maintenance_mode", "0") === "1" && session.role !== "admin") return { session: null, error: jsonError("MAINTENANCE", "The service is in maintenance mode. Try again shortly.", 503) }; return { session, error: null }; }

export async function requireAdminApi(request: NextRequest | Request, options: RequireOptions = {}): Promise<{ session: SessionUser; error: null } | { session: null; error: NextResponse }> { return requireApiUser(request, { ...options, roles: ["admin"] }); }

export async function requireStaffApi(request: NextRequest | Request, options: RequireOptions = {}): Promise<{ session: SessionUser; error: null } | { session: null; error: NextResponse }> { return requireApiUser(request, { ...options, roles: ["admin", "support"] }); }

export function handleApiError(error: unknown): NextResponse { if (error instanceof DomainError) return jsonError(error.code, error.message, error.status); console.error("Unhandled API error:", error); return jsonError("INTERNAL_ERROR", "Something went wrong on our side. Try again.", 500); }

export function rateLimitResponse(retryAfterSec: number): NextResponse { const response = jsonError("RATE_LIMITED", "Too many requests. Wait a moment and try again.", 429); response.headers.set("Retry-After", String(retryAfterSec)); return response; }

export function isUniqueViolation(error: unknown): boolean { return error instanceof Error && /UNIQUE constraint failed/i.test(error.message); }
