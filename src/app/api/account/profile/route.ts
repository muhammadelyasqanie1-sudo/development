import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, requireApiUser } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { getUserById, serializeUser } from "@/lib/users";
import { profileSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const parsed = await parseBody(request, profileSchema);
    if (parsed.error) return parsed.error;
    getDb().prepare("UPDATE users SET name = ?, updated_at = ? WHERE id = ?").run(parsed.data.name, Date.now(), session.id);
    logAudit({ actorId: session.id, actorRole: session.role, action: "profile.updated", entityType: "user", entityId: session.id, ip: getClientIp(request) });
    const user = getUserById(session.id);
    if (!user) return jsonError("NOT_FOUND", "Account not found.", 404);
    return jsonOk({ ok: true, user: serializeUser(user) });
  } catch (error) {
    return handleApiError(error);
  }
}
