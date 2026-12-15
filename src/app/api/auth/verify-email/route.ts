import { getClientIp, guardOrigin, handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { withTx } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { consumeAuthTokenTx } from "@/lib/tokens";
import { verifyEmailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = guardOrigin(request);
    if (originError) return originError;
    const ip = getClientIp(request);
    const limit = rateLimit(`verify-email:ip:${ip}`, 20, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { data, error } = await parseBody(request, verifyEmailSchema);
    if (error) return error;

    const userId = withTx((tx) => {
      const token = consumeAuthTokenTx(tx, data.token, "verify_email");
      if (!token) return null;
      tx.prepare("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?").run(
        Date.now(),
        Date.now(),
        token.userId,
      );
      return token.userId;
    });
    if (!userId) return jsonError("INVALID_TOKEN", "This verification link is invalid or has expired.", 400);
    logAudit({ actorId: userId, actorRole: "customer", action: "email.verified", entityType: "user", entityId: userId, ip });
    return jsonOk({ ok: true, message: "Your email address is verified." });
  } catch (error) {
    return handleApiError(error);
  }
}
