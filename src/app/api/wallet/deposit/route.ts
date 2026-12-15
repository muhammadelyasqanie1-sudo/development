import { getClientIp, handleApiError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { appUrl } from "@/lib/email";
import { createDeposit, serializePayment } from "@/lib/payments/stripe";
import { rateLimit } from "@/lib/rate-limit";
import { depositSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`deposit:user:${session.id}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const parsed = await parseBody(request, depositSchema);
    if (parsed.error) return parsed.error;

    const result = await createDeposit({
      userId: session.id,
      amountMinor: parsed.data.amountMinor,
      idempotencyKey: parsed.data.idempotencyKey,
      baseUrl: appUrl(),
    });
    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action: "deposit.checkout_created",
      entityType: "payment",
      entityId: result.payment.id,
      metadata: { amountMinor: parsed.data.amountMinor, replayed: result.replayed },
      ip: getClientIp(request),
    });
    return jsonOk({ ok: true, payment: serializePayment(result.payment), replayed: result.replayed }, result.replayed ? 200 : 201);
  } catch (error) {
    return handleApiError(error);
  }
}
