import { getClientIp, handleApiError, jsonError, jsonOk, parseBody, rateLimitResponse, requireStaffApi } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getDb, withTx } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { uuid } from "@/lib/security";
import { addTicketMessage, getTicketDetail } from "@/lib/support";
import { adminTicketUpdateSchema } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireStaffApi(request);
    if (error) return error;
    const limit = rateLimit(`admin:support:${session.id}`, 120, 60 * 1000);
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSec);
    const { id } = await params;
    const parsed = await parseBody(request, adminTicketUpdateSchema);
    if (parsed.error) return parsed.error;
    const d = parsed.data;
    const db = getDb();
    const ticket = db.prepare("SELECT id, ticket_code, user_id, status FROM support_tickets WHERE id = ?").get(id) as
      | { id: string; ticket_code: string; user_id: string; status: string }
      | undefined;
    if (!ticket) return jsonError("TICKET_NOT_FOUND", "Support ticket was not found.", 404);

    if (d.reply && d.reply.trim().length > 0) {
      addTicketMessage({
        ticketId: id,
        senderId: session.id,
        senderRole: session.role === "admin" ? "admin" : "support",
        body: d.reply.trim(),
        forceStatus: d.status,
      });
      if (d.priority) db.prepare("UPDATE support_tickets SET priority = ?, updated_at = ? WHERE id = ?").run(d.priority, Date.now(), id);
    } else {
      const nextStatus = d.status || ticket.status;
      withTx((tx) => {
        tx.prepare("UPDATE support_tickets SET status = ?, priority = COALESCE(?, priority), updated_at = ? WHERE id = ?").run(
          nextStatus,
          d.priority || null,
          Date.now(),
          id,
        );
        if (nextStatus !== ticket.status) {
          tx.prepare("INSERT INTO notifications (id, user_id, title, body, type, link, created_at) VALUES (?, ?, ?, ?, 'info', ?, ?)").run(
            uuid(),
            ticket.user_id,
            "Support ticket updated",
            `Ticket ${ticket.ticket_code} is now ${nextStatus.replaceAll("_", " ")}.`,
            `/dashboard/support/${id}`,
            Date.now(),
          );
        }
      });
    }

    logAudit({
      actorId: session.id,
      actorRole: session.role,
      action: "admin.support.updated",
      entityType: "support_ticket",
      entityId: id,
      metadata: { status: d.status || null, priority: d.priority || null, replied: Boolean(d.reply) },
      ip: getClientIp(request),
    });
    const detail = getTicketDetail(id);
    return jsonOk({ ok: true, ticket: detail });
  } catch (error) {
    return handleApiError(error);
  }
}
