import { getClientIp, handleApiError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { uuid } from "@/lib/security";
import { faqSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const parsed = await parseBody(request, faqSchema);
    if (parsed.error) return parsed.error;
    const d = parsed.data;
    const id = `faq_${uuid()}`;
    const now = Date.now();
    getDb()
      .prepare("INSERT INTO faqs (id, question, answer, category, sort_order, published, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(id, d.question, d.answer, d.category, d.sortOrder, d.published ? 1 : 0, now, now);
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.faq.created", entityType: "faq", entityId: id, ip: getClientIp(request) });
    return jsonOk({ ok: true, id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
