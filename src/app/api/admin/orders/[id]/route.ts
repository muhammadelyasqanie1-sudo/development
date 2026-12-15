import { z } from "zod";
import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireAdminApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import {
  addManualMessage,
  adminCompleteOrder,
  adminFailAndRefundOrder,
  assignNumberToOrder,
  getOrderDetail,
} from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("assign_number"),
    phoneNumber: z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,19}$/, "Enter a valid phone number with country code."),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("manual_message"),
    sender: z.string().trim().min(2).max(80),
    body: z.string().trim().min(1).max(2000),
  }),
  z.object({ action: z.literal("complete"), note: z.string().trim().max(500).optional() }),
  z.object({ action: z.literal("fail"), note: z.string().trim().max(500).optional() }),
]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireAdminApi(request);
    if (error) return error;
    const limit = rateLimit(`admin:order:${session.id}`, 120, 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    const parsed = await parseBody(request, schema);
    if (parsed.error) return parsed.error;
    const ip = getClientIp(request);

    if (parsed.data.action === "assign_number") {
      assignNumberToOrder(id, session.id, parsed.data.phoneNumber, parsed.data.note);
    } else if (parsed.data.action === "manual_message") {
      addManualMessage(id, session.id, { sender: parsed.data.sender, body: parsed.data.body });
    } else if (parsed.data.action === "complete") {
      await adminCompleteOrder(id, session.id, parsed.data.note);
    } else {
      adminFailAndRefundOrder(id, session.id, parsed.data.note);
    }

    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action:
        parsed.data.action === "assign_number"
          ? "admin.order.number_assigned"
          : parsed.data.action === "manual_message"
            ? "admin.order.manual_message_added"
            : parsed.data.action === "complete"
              ? "admin.order.completed"
              : "admin.order.failed_refunded",
      entityType: "order",
      entityId: id,
      metadata: parsed.data.action === "manual_message" ? { sender: parsed.data.sender } : parsed.data.action === "assign_number" ? { note: parsed.data.note || null } : { note: parsed.data.note || null },
      ip,
    });
    const order = getOrderDetail(id, { id: session.id, role: session.role });
    if (!order) return jsonError("ORDER_NOT_FOUND", "Order was not found.", 404);
    return jsonOk({ ok: true, order });
  } catch (error) {
    return handleApiError(error);
  }
}
