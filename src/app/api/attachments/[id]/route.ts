import { handleApiError, jsonError, requireApiUser } from "@/lib/api";
import { getDb } from "@/lib/db";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, error } = await requireApiUser(request, { csrf: false });
    if (error) return error;
    const { id } = await params;
    const row = getDb()
      .prepare(
        `SELECT a.filename, a.mime_type, a.data, t.user_id AS ticket_user_id
         FROM ticket_attachments a JOIN support_tickets t ON t.id = a.ticket_id WHERE a.id = ?`,
      )
      .get(id) as { filename: string; mime_type: string; data: Uint8Array; ticket_user_id: string } | undefined;
    if (!row) return jsonError("ATTACHMENT_NOT_FOUND", "Attachment was not found.", 404);
    const isStaff = session.role === "admin" || session.role === "support";
    if (row.ticket_user_id !== session.id && !isStaff) return jsonError("ATTACHMENT_NOT_FOUND", "Attachment was not found.", 404);
    const source = row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data as ArrayBufferLike);
    const bytes = new Uint8Array(source.byteLength);
    bytes.set(source);
    return new Response(bytes.buffer, {
      status: 200,
      headers: {
        "Content-Type": row.mime_type,
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
