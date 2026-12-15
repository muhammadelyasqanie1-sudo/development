import { handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { getDb } from "@/lib/db";
import { orderRow } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { uuid } from "@/lib/security";
import { testimonialSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`order:review:${session.id}`, 5, 24 * 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    const parsed = await parseBody(request, testimonialSchema);
    if (parsed.error) return parsed.error;
    if (parsed.data.orderId !== id) return jsonError("INVALID_ORDER", "Order reference does not match.", 422);

    const order = orderRow(id);
    if (!order || order.user_id !== session.id) return jsonError("ORDER_NOT_FOUND", "Order was not found.", 404);
    if (order.status !== "completed") return jsonError("REVIEW_NOT_ALLOWED", "Only completed orders can be reviewed.", 409);
    const db = getDb();
    const existing = db.prepare("SELECT id FROM testimonials WHERE order_id = ?").get(id);
    if (existing) return jsonError("REVIEW_EXISTS", "This order already has a review.", 409);
    db.prepare("INSERT INTO testimonials (id, user_id, order_id, rating, body, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)").run(
      `tst_${uuid()}`,
      session.id,
      id,
      parsed.data.rating,
      parsed.data.body,
      Date.now(),
    );
    return jsonOk({ ok: true, message: "Thank you. Your review is waiting for moderation." }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
