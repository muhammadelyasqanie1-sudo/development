import { handleApiError, jsonError, jsonOk, rateLimitResponse, requireApiUser } from "@/lib/api";
import { cancelOrderByUser, getOrderDetail } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`order:cancel:${session.id}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    await cancelOrderByUser(id, session.id);
    const order = getOrderDetail(id, { id: session.id, role: session.role });
    if (!order) return jsonError("ORDER_NOT_FOUND", "Order was not found.", 404);
    return jsonOk({ ok: true, order });
  } catch (error) {
    return handleApiError(error);
  }
}
