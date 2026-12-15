import { handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { getOrderDetail, listOrdersForUser, createOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { orderCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { session, error } = await requireApiUser(request, { csrf: false });
    if (error) return error;
    const status = new URL(request.url).searchParams.get("status");
    const orders = listOrdersForUser(session.id, status, 100);
    return jsonOk({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`order:create:${session.id}`, 20, 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const parsed = await parseBody(request, orderCreateSchema);
    if (parsed.error) return parsed.error;

    const result = await createOrder({
      userId: session.id,
      offerId: parsed.data.offerId,
      idempotencyKey: parsed.data.idempotencyKey,
      expectedPriceMinor: parsed.data.expectedPriceMinor,
    });
    const detail = getOrderDetail(result.order.id, { id: session.id, role: session.role });
    if (!detail) return jsonError("ORDER_NOT_FOUND", "Order was not found after creation.", 500);
    return jsonOk(
      {
        ok: true,
        order: detail,
        replayed: result.replayed,
        failureMessage: result.failureMessage || null,
      },
      result.replayed ? 200 : 201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
