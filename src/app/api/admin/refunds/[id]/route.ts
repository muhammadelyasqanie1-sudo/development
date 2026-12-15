import { getClientIp, handleApiError, jsonOk, parseBody, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { decideRefund } from "@/lib/orders";
import { refundDecisionSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const { id } = await params;
    const parsed = await parseBody(request, refundDecisionSchema);
    if (parsed.error) return parsed.error;
    await decideRefund(id, parsed.data.decision, session.id, parsed.data.note);
    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action: parsed.data.decision === "approve" ? "admin.refund.approved" : "admin.refund.rejected",
      entityType: "refund",
      entityId: id,
      metadata: { note: parsed.data.note || null },
      ip: getClientIp(request),
    });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
