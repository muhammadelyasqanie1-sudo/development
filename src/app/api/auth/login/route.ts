import { createSessionForUser, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { guardOrigin, handleApiError, jsonError, jsonOk, parseBody, getClientIp, rateLimitResponse } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { decryptText, hashPassword, verifyPassword, verifyTotp } from "@/lib/security";
import { getUserByEmail, serializeUser } from "@/lib/users";
import { loginSchema } from "@/lib/validation";

let dummyHash: string | null = null;
function getDummyHash(): string {
  if (!dummyHash) dummyHash = hashPassword("not-a-real-password-for-timing");
  return dummyHash;
}

export async function POST(request: Request) {
  try {
    const originError = guardOrigin(request);
    if (originError) return originError;
    const ip = getClientIp(request);
    const { data, error } = await parseBody(request, loginSchema);
    if (error) return error;

    const ipLimit = rateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSec);
    const emailLimit = rateLimit(`login:email:${data.email}`, 8, 15 * 60 * 1000);
    if (!emailLimit.allowed) return rateLimitResponse(emailLimit.retryAfterSec);

    const user = getUserByEmail(data.email);
    const passwordOk = verifyPassword(data.password, user?.password_hash || getDummyHash());
    if (!user || !passwordOk) {
      return jsonError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401);
    }
    if (user.status !== "active") {
      return jsonError("ACCOUNT_SUSPENDED", "This account is suspended. Contact support for help.", 403);
    }
    if (Number(user.twofa_enabled) === 1) {
      if (!data.totp) {
        return jsonError("TWO_FACTOR_REQUIRED", "Enter the 6-digit code from your authenticator app.", 401, { twoFactorRequired: true });
      }
      let secret: string | null = null;
      try {
        secret = user.twofa_secret ? decryptText(user.twofa_secret) : null;
      } catch {
        secret = null;
      }
      if (!secret || !verifyTotp(secret, data.totp)) {
        return jsonError("INVALID_TWO_FACTOR", "The authenticator code is not valid.", 401, { twoFactorRequired: true });
      }
    }

    const session = createSessionForUser(user.id, {
      ip,
      userAgent: request.headers.get("user-agent"),
    });
    logAudit({ actorId: user.id, actorRole: user.role, action: "user.login", entityType: "user", entityId: user.id, ip });
    const response = jsonOk({ ok: true, user: serializeUser(user), csrfToken: session.csrfToken });
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions(session.expiresAt));
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
