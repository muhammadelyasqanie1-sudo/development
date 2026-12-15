import { z } from "zod";
import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { decryptText, encryptText, generateTotpSecret, totpUri, verifyPassword, verifyTotp } from "@/lib/security";
import { getUserById } from "@/lib/users";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("setup") }),
  z.object({ action: z.literal("enable"), code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.") }),
  z.object({ action: z.literal("disable"), password: z.string().min(1).max(200) }),
]);

export async function POST(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`2fa:user:${session.id}`, 15, 15 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const parsed = await parseBody(request, schema);
    if (parsed.error) return parsed.error;
    const user = getUserById(session.id);
    if (!user) return jsonError("NOT_FOUND", "Account not found.", 404);
    const db = getDb();

    if (parsed.data.action === "setup") {
      if (Number(user.twofa_enabled) === 1) {
        return jsonError("TWO_FACTOR_ACTIVE", "Two-factor authentication is already active. Disable it before setting a new authenticator.", 409);
      }
      const secret = generateTotpSecret();
      db.prepare("UPDATE users SET twofa_secret = ?, twofa_enabled = 0, updated_at = ? WHERE id = ?").run(encryptText(secret), Date.now(), user.id);
      return jsonOk({ ok: true, secret, uri: totpUri(user.email, secret) });
    }

    if (parsed.data.action === "enable") {
      let secret: string | null = null;
      try {
        secret = user.twofa_secret ? decryptText(user.twofa_secret) : null;
      } catch {
        secret = null;
      }
      if (!secret) return jsonError("SETUP_REQUIRED", "Start two-factor setup first.", 409);
      if (!verifyTotp(secret, parsed.data.code)) return jsonError("INVALID_TWO_FACTOR", "The authenticator code is not valid.", 400);
      db.prepare("UPDATE users SET twofa_enabled = 1, updated_at = ? WHERE id = ?").run(Date.now(), user.id);
      logAudit({ actorId: user.id, actorRole: user.role, action: "2fa.enabled", entityType: "user", entityId: user.id, ip: getClientIp(request) });
      return jsonOk({ ok: true, message: "Two-factor authentication is active." });
    }

    if (!verifyPassword(parsed.data.password, user.password_hash)) {
      return jsonError("INVALID_PASSWORD", "Your password is incorrect.", 400);
    }
    db.prepare("UPDATE users SET twofa_enabled = 0, twofa_secret = NULL, updated_at = ? WHERE id = ?").run(Date.now(), user.id);
    logAudit({ actorId: user.id, actorRole: user.role, action: "2fa.disabled", entityType: "user", entityId: user.id, ip: getClientIp(request) });
    return jsonOk({ ok: true, message: "Two-factor authentication is disabled." });
  } catch (error) {
    return handleApiError(error);
  }
}
