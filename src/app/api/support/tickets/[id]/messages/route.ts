import { handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireApiUser } from "@/lib/api";
import { getDb } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { addTicketMessage, getTicketDetail } from "@/lib/support";
import { ticketReplySchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const limit = rateLimit(`support:reply:${session.id}`, 40, 60 * 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    const parsed = await parseBody(request, ticketReplySchema);
    if (parsed.error) return parsed.error;
    const ticket = getDb().prepare("SELECT id, user_id FROM support_tickets WHERE id = ?").get(id) as { id: string; user_id: string } | undefined;
    if (!ticket || ticket.user_id !== session.id) return jsonError("TICKET_NOT_FOUND", "Support ticket was not found.", 404);
    addTicketMessage({
      ticketId: id,
      senderId: session.id,
      senderRole: "customer",
      body: parsed.data.body,
      attachment: parsed.data.attachment,
    });
    const detail = getTicketDetail(id);
    return jsonOk({ ok: true, ticket: detail });
  } catch (error) {
    return handleApiError(error);
  }
}
