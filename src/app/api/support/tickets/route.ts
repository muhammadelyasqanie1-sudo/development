import { getClientIp, handleApiError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { createTicket, listUserTickets } from "@/lib/support";
import { rateLimit } from "@/lib/rate-limit";
import { ticketCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const { session, error } = await requireApiUser(request, { csrf: false });
    if (error) return error;
    return jsonOk({ tickets: listUserTickets(session.id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`support:create:${session.id}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const parsed = await parseBody(request, ticketCreateSchema);
    if (parsed.error) return parsed.error;
    const ticket = createTicket({
      userId: session.id,
      subject: parsed.data.subject,
      category: parsed.data.category,
      priority: parsed.data.priority,
      body: parsed.data.body,
      attachment: parsed.data.attachment,
    });
    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action: "support.ticket_created",
      entityType: "support_ticket",
      entityId: ticket.id,
      metadata: { ticketCode: ticket.ticketCode },
      ip: getClientIp(request),
    });
    return jsonOk({ ok: true, ...ticket }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
