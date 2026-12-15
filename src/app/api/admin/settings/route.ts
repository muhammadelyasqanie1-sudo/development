import { getClientIp, handleApiError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getSettings, setSetting } from "@/lib/db";
import { settingsSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const parsed = await parseBody(request, settingsSchema);
    if (parsed.error) return parsed.error;
    const changes: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value === undefined) continue;
      setSetting(key, value);
      changes[key] = value;
    }
    logAudit({ actorId: session.id, actorRole: session.role, action: "admin.settings.updated", entityType: "settings", metadata: changes, ip: getClientIp(request) });
    return jsonOk({ ok: true, settings: getSettings() });
  } catch (error) {
    return handleApiError(error);
  }
}
