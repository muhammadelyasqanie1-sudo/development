import { z } from "zod";
import { handleApiError, jsonOk, parseBody, requireApiUser } from "@/lib/api";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { session, error } = await requireApiUser(request, { csrf: false });
    if (error) return error;
    const rows = getDb()
      .prepare("SELECT id, title, body, type, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
      .all(session.id) as { id: string; title: string; body: string; type: string; link: string | null; read_at: number | null; created_at: number }[];
    const unread = getDb().prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL").get(session.id) as { n: number };
    return jsonOk({
      unread: unread.n,
      notifications: rows.map((row) => ({
        id: row.id,
        title: row.title,
        body: row.body,
        type: row.type,
        link: row.link,
        readAt: row.read_at,
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, error } = await requireApiUser(request);
    if (error) return error;
    const parsed = await parseBody(request, z.object({ all: z.boolean().optional(), id: z.string().min(4).max(80).optional() }));
    if (parsed.error) return parsed.error;
    const db = getDb();
    if (parsed.data.all) {
      db.prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").run(Date.now(), session.id);
    } else if (parsed.data.id) {
      db.prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?").run(Date.now(), parsed.data.id, session.id);
    }
    return jsonOk({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
