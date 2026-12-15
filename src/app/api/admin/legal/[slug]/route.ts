import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { legalSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const { slug } = await params;
    const parsed = await parseBody(request, legalSchema);
    if (parsed.error) return parsed.error;
    if (parsed.data.slug !== slug) return jsonError("SLUG_MISMATCH", "The page slug does not match the request.", 422);
    getDb()
      .prepare(
        `INSERT INTO legal_pages (slug, title, body, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET title = excluded.title, body = excluded.body, updated_at = excluded.updated_at`,
      )
      .run(slug, parsed.data.title, parsed.data.body, Date.now());
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.legal.updated", entityType: "legal_page", entityId: slug, ip: getClientIp(request) });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
