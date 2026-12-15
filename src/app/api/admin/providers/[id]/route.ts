import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { getProviderAdapter } from "@/lib/providers";
import { providerUpdateSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const { id } = await params;
    const parsed = await parseBody(request, providerUpdateSchema);
    if (parsed.error) return parsed.error;
    const db = getDb();
    const provider = db.prepare("SELECT id, adapter, enabled FROM providers WHERE id = ?").get(id) as
      | { id: string; adapter: string; enabled: number }
      | undefined;
    if (!provider) return jsonError("PROVIDER_NOT_FOUND", "Provider was not found.", 404);

    if (parsed.data.enabled !== undefined) {
      db.prepare("UPDATE providers SET enabled = ?, updated_at = ? WHERE id = ?").run(parsed.data.enabled ? 1 : 0, Date.now(), id);
    }

    if (parsed.data.action === "health") {
      const adapter = getProviderAdapter(provider.adapter);
      const health = adapter.isConfigured()
        ? await adapter.healthCheck()
        : { status: "down" as const, error: "Provider credentials are not configured." };
      db.prepare("UPDATE providers SET health_status = ?, last_checked_at = ?, last_error = ?, updated_at = ? WHERE id = ?").run(
        health.status,
        Date.now(),
        health.error || null,
        Date.now(),
        id,
      );
    }

    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action: parsed.data.action === "health" ? "admin.provider.health_check" : "admin.provider.updated",
      entityType: "provider",
      entityId: id,
      metadata: parsed.data,
      ip: getClientIp(request),
    });
    const updated = db.prepare("SELECT id, name, enabled, health_status, last_checked_at, last_error FROM providers WHERE id = ?").get(id);
    return jsonOk({ ok: true, provider: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
