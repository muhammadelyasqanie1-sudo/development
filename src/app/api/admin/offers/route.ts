import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { uuid } from "@/lib/security";
import { offerCreateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const parsed = await parseBody(request, offerCreateSchema);
    if (parsed.error) return parsed.error;
    const d = parsed.data;
    const db = getDb();
    const country = db.prepare("SELECT code FROM countries WHERE code = ?").get(d.countryCode);
    if (!country) return jsonError("INVALID_COUNTRY", "Add the country before creating an offer.", 422);
    const service = db.prepare("SELECT slug FROM services WHERE slug = ?").get(d.serviceSlug);
    if (!service) return jsonError("INVALID_SERVICE", "Add the service before creating an offer.", 422);
    const provider = db.prepare("SELECT id FROM providers WHERE id = ?").get(d.providerId);
    if (!provider) return jsonError("INVALID_PROVIDER", "Choose a supported provider.", 422);
    const now = Date.now();
    const id = `off_${uuid()}`;
    db.prepare(
      `INSERT INTO offers (id, country_code, service_slug, provider_id, number_type, duration_minutes, price_minor, cost_minor,
         currency, status, available_count, limitations, popularity, external_ref, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, 0, ?, ?, ?)`,
    ).run(
      id,
      d.countryCode,
      d.serviceSlug,
      d.providerId,
      d.numberType,
      d.durationMinutes,
      d.priceMinor,
      d.costMinor,
      d.status,
      d.availableCount,
      d.limitations,
      d.externalRef || null,
      now,
      now,
    );
    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action: "admin.offer.created",
      entityType: "offer",
      entityId: id,
      metadata: { countryCode: d.countryCode, serviceSlug: d.serviceSlug, priceMinor: d.priceMinor, availableCount: d.availableCount, providerId: d.providerId },
      ip: getClientIp(request),
    });
    return jsonOk({ ok: true, id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
