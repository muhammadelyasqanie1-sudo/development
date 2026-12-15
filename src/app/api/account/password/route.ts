import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { withTx } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { hashPassword, verifyPassword } from "@/lib/security";
import { getUserById } from "@/lib/users";
import { changePasswordSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`change-password:user:${session.id}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const parsed = await parseBody(request, changePasswordSchema);
    if (parsed.error) return parsed.error;

    const user = getUserById(session.id);
    if (!user) return jsonError("NOT_FOUND", "Account not found.", 404);
    if (!verifyPassword(parsed.data.currentPassword, user.password_hash)) {
      return jsonError("INVALID_PASSWORD", "Your current password is incorrect.", 400);
    }
    if (verifyPassword(parsed.data.newPassword, user.password_hash)) {
      return jsonError("SAME_PASSWORD", "Choose a password that is different from the current one.", 422);
    }
    withTx((tx) => {
      tx.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hashPassword(parsed.data.newPassword), Date.now(), session.id);
      tx.prepare("DELETE FROM sessions WHERE user_id = ? AND id <> ?").run(session.id, session.sessionId);
    });
    logAudit({ actorId: session.id, actorRole: session.role, action: "password.changed", entityType: "user", entityId: session.id, ip: getClientIp(request) });
    return jsonOk({ ok: true, message: "Password updated. Other sessions were signed out." });
  } catch (error) {
    return handleApiError(error);
  }
}
