import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { offerUpdateSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const { id } = await params;
    const parsed = await parseBody(request, offerUpdateSchema);
    if (parsed.error) return parsed.error;
    const db = getDb();
    const offer = db.prepare("SELECT id FROM offers WHERE id = ?").get(id);
    if (!offer) return jsonError("OFFER_NOT_FOUND", "Offer was not found.", 404);
    const d = parsed.data;
    const fields: string[] = [];
    const values: Array<string | number | null> = [];
    const map: Record<string, string | number | null | undefined> = {
      price_minor: d.priceMinor,
      cost_minor: d.costMinor,
      available_count: d.availableCount,
      status: d.status,
      limitations: d.limitations,
      external_ref: d.externalRef === "" ? null : d.externalRef,
      duration_minutes: d.durationMinutes,
      provider_id: d.providerId,
    };
    for (const [column, value] of Object.entries(map)) {
      if (value !== undefined) {
        fields.push(`${column} = ?`);
        values.push(value);
      }
    }
    if (fields.length === 0) return jsonError("NO_CHANGES", "Nothing to update.", 422);
    fields.push("updated_at = ?");
    values.push(Date.now());
    db.prepare(`UPDATE offers SET ${fields.join(", ")} WHERE id = ?`).run(...values, id);
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.offer.updated", entityType: "offer", entityId: id, metadata: d, ip: getClientIp(request) });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
