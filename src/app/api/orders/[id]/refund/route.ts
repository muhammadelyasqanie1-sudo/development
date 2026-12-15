import { handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { getOrderDetail, requestRefund } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { refundRequestSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`order:refund:${session.id}`, 6, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    const parsed = await parseBody(request, refundRequestSchema);
    if (parsed.error) return parsed.error;
    requestRefund(id, session.id, parsed.data.reason);
    const order = getOrderDetail(id, { id: session.id, role: session.role });
    if (!order) return jsonError("ORDER_NOT_FOUND", "Order was not found.", 404);
    return jsonOk({ ok: true, order });
  } catch (error) {
    return handleApiError(error);
  }
}
