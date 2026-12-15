import { handleApiError, jsonError, jsonOk, requireApiUser } from "@/lib/api";
import { getTicketDetail } from "@/lib/support";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request, { csrf: false });
    if (error) return error;
    const { id } = await params;
    const ticket = getTicketDetail(id);
    if (!ticket) return jsonError("TICKET_NOT_FOUND", "Support ticket was not found.", 404);
    const isStaff = session.role === "admin" || session.role === "support";
    if (ticket.userId !== session.id && !isStaff) return jsonError("TICKET_NOT_FOUND", "Support ticket was not found.", 404);
    return jsonOk({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}
