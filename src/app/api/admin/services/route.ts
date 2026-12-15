import { getClientIp, handleApiError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { serviceSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const parsed = await parseBody(request, serviceSchema);
    if (parsed.error) return parsed.error;
    const d = parsed.data;
    const now = Date.now();
    getDb()
      .prepare(
        `INSERT INTO services (slug, name, category, description, icon, brand_color, restrictions, terms, active, popularity, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET name = excluded.name, category = excluded.category, description = excluded.description,
           icon = excluded.icon, brand_color = excluded.brand_color, restrictions = excluded.restrictions, terms = excluded.terms,
           active = excluded.active, popularity = excluded.popularity, updated_at = excluded.updated_at`,
      )
      .run(d.slug, d.name, d.category, d.description, d.icon, d.brandColor, d.restrictions, d.terms, d.active ? 1 : 0, d.popularity, now, now);
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.service.upsert", entityType: "service", entityId: d.slug, ip: getClientIp(request) });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
