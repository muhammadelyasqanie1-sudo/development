import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { faqSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const { id } = await params;
    const parsed = await parseBody(request, faqSchema);
    if (parsed.error) return parsed.error;
    const d = parsed.data;
    const result = getDb()
      .prepare("UPDATE faqs SET question = ?, answer = ?, category = ?, sort_order = ?, published = ?, updated_at = ? WHERE id = ?")
      .run(d.question, d.answer, d.category, d.sortOrder, d.published ? 1 : 0, Date.now(), id);
    if (Number(result.changes) === 0) return jsonError("FAQ_NOT_FOUND", "FAQ entry was not found.", 404);
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.faq.updated", entityType: "faq", entityId: id, ip: getClientIp(request) });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const { id } = await params;
    const result = getDb().prepare("DELETE FROM faqs WHERE id = ?").run(id);
    if (Number(result.changes) === 0) return jsonError("FAQ_NOT_FOUND", "FAQ entry was not found.", 404);
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.faq.deleted", entityType: "faq", entityId: id, ip: getClientIp(request) });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
