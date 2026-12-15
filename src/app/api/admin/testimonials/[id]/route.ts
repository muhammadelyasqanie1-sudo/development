import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { testimonialModerationSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const { id } = await params;
    const parsed = await parseBody(request, testimonialModerationSchema);
    if (parsed.error) return parsed.error;
    const result = getDb()
      .prepare("UPDATE testimonials SET status = ?, moderated_at = ? WHERE id = ?")
      .run(parsed.data.status, Date.now(), id);
    if (Number(result.changes) === 0) return jsonError("REVIEW_NOT_FOUND", "Review was not found.", 404);
    logAudit({ actorId: session.id, actorRole: session.role, action: `admin.testimonial.${parsed.data.status}`, entityType: "testimonial", entityId: id, ip: getClientIp(request) });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
