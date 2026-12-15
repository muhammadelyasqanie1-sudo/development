import { handleApiError, jsonError, jsonOk, requireApiUser } from "@/lib/api";
import { getOrderDetail } from "@/lib/orders";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request, { csrf: false });
    if (error) return error;
    const { id } = await params;
    const order = getOrderDetail(id, { id: session.id, role: session.role });
    if (!order) return jsonError("ORDER_NOT_FOUND", "Order was not found.", 404);
    return jsonOk({ order });
  } catch (error) {
    return handleApiError(error);
  }
}
