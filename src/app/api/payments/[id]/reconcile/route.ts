import { handleApiError, jsonOk, rateLimitResponse, requireApiUser } from "@/lib/api";
import { reconcilePayment, serializePayment } from "@/lib/payments/stripe";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`reconcile:user:${session.id}`, 30, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    const payment = await reconcilePayment(id, session.id);
    return jsonOk({ ok: true, payment: serializePayment(payment) });
  } catch (error) {
    return handleApiError(error);
  }
}
