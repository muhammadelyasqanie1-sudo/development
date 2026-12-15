import { getClientIp, guardOrigin, handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { withTx } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { hashPassword } from "@/lib/security";
import { consumeAuthTokenTx } from "@/lib/tokens";
import { resetPasswordSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const originError = guardOrigin(request);
    if (originError) return originError;
    const ip = getClientIp(request);
    const limit = rateLimit(`reset:ip:${ip}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { data, error } = await parseBody(request, resetPasswordSchema);
    if (error) return error;

    const result = withTx((tx) => {
      const token = consumeAuthTokenTx(tx, data.token, "reset_password");
      if (!token) return null;
      const now = Date.now();
      tx.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hashPassword(data.password), now, token.userId);
      tx.prepare("DELETE FROM sessions WHERE user_id = ?").run(token.userId);
      return token.userId;
    });
    if (!result) return jsonError("INVALID_TOKEN", "This reset link is invalid or has expired. Request a new one.", 400);
    logAudit({ actorId: result, actorRole: "customer", action: "password.reset", entityType: "user", entityId: result, ip });
    return jsonOk({ ok: true, message: "Your password was reset. Sign in with the new password." });
  } catch (error) {
    return handleApiError(error);
  }
}
