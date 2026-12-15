import { getClientIp, handleApiError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { countrySchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const parsed = await parseBody(request, countrySchema);
    if (parsed.error) return parsed.error;
    const d = parsed.data;
    const now = Date.now();
    getDb()
      .prepare(
        `INSERT INTO countries (code, name, dial_code, flag, region, description, active, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(code) DO UPDATE SET name = excluded.name, dial_code = excluded.dial_code, flag = excluded.flag,
           region = excluded.region, description = excluded.description, active = excluded.active,
           sort_order = excluded.sort_order, updated_at = excluded.updated_at`,
      )
      .run(d.code, d.name, d.dialCode, d.flag, d.region, d.description, d.active ? 1 : 0, d.sortOrder, now, now);
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.country.upsert", entityType: "country", entityId: d.code, ip: getClientIp(request) });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
