import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb, withTx } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { adminUserActionSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const limit = rateLimit(`admin:user:${session.id}`, 120, 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    const parsed = await parseBody(request, adminUserActionSchema);
    if (parsed.error) return parsed.error;
    const db = getDb();
    const target = db.prepare("SELECT id, role, status, email FROM users WHERE id = ?").get(id) as
      | { id: string; role: string; status: string; email: string }
      | undefined;
    if (!target) return jsonError("USER_NOT_FOUND", "User was not found.", 404);

    if (parsed.data.action === "suspend") {
      if (target.id === session.id) return jsonError("SELF_ACTION", "You cannot suspend your own account.", 400);
      withTx((tx) => {
        tx.prepare("UPDATE users SET status = 'suspended', updated_at = ? WHERE id = ?").run(Date.now(), target.id);
        tx.prepare("DELETE FROM sessions WHERE user_id = ?").run(target.id);
      });
    } else if (parsed.data.action === "activate") {
      db.prepare("UPDATE users SET status = 'active', updated_at = ? WHERE id = ?").run(Date.now(), target.id);
    } else if (parsed.data.action === "verify_email") {
      db.prepare("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?").run(Date.now(), Date.now(), target.id);
    } else if (parsed.data.action === "role") {
      if (!parsed.data.role) return jsonError("VALIDATION_ERROR", "Choose a role.", 422);
      if (target.id === session.id && parsed.data.role !== "admin") {
        return jsonError("SELF_ACTION", "You cannot remove your own administrator role.", 400);
      }
      if (target.role === "admin" && parsed.data.role !== "admin") {
        const admins = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active'").get() as { n: number };
        if (admins.n <= 1) return jsonError("LAST_ADMIN", "At least one active administrator is required.", 409);
      }
      db.prepare("UPDATE users SET role = ?, updated_at = ? WHERE id = ?").run(parsed.data.role, Date.now(), target.id);
    }

    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action: `admin.user.${parsed.data.action}`,
      entityType: "user",
      entityId: target.id,
      metadata: { email: target.email, role: parsed.data.role || null, reason: parsed.data.reason || null },
      ip: getClientIp(request),
    });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
