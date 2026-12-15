import { z } from "zod";
import { handleApiError, jsonError, jsonOk, parseBody, requireApiUser } from "@/lib/api";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { session, error } = await requireApiUser(request, { csrf: false });
    if (error) return error;
    const rows = getDb()
      .prepare(
        "SELECT id, created_at, last_seen_at, expires_at, ip, user_agent FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC",
      )
      .all(session.id, Date.now()) as { id: string; created_at: number; last_seen_at: number; expires_at: number; ip: string | null; user_agent: string | null }[];
    return jsonOk({
      sessions: rows.map((row) => ({
        id: row.id,
        createdAt: row.created_at,
        lastSeenAt: row.last_seen_at,
        expiresAt: row.expires_at,
        ip: row.ip,
        userAgent: row.user_agent,
        current: row.id === session.sessionId,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const parsed = await parseBody(request, z.object({ sessionId: z.string().min(8).max(80) }));
    if (parsed.error) return parsed.error;
    if (parsed.data.sessionId === session.sessionId) {
      return jsonError("CURRENT_SESSION", "Use sign out to end your current session.", 400);
    }
    const result = getDb().prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?").run(parsed.data.sessionId, session.id);
    if (Number(result.changes) === 0) return jsonError("NOT_FOUND", "Session not found.", 404);
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
