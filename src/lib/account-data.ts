import { getDb } from "./db";

export type OrderListRow = { id: string; order_code: string; country_code: string; country_name: string; country_flag: string; service_slug: string; service_name: string; number_type: "temporary" | "rental"; duration_minutes: number; amount_minor: number; currency: string; status: string; failure_reason: string | null; created_at: number; updated_at: number; activated_at: number | null; expires_at: number | null };

export function countUserOrdersByStatus(userId: string): Record<string, number> {
  const rows = getDb().prepare("SELECT status, COUNT(*) AS n FROM orders WHERE user_id = ? GROUP BY status").all(userId) as { status: string; n: number }[];
  const counts: Record<string, number> = { all: 0 };
  for (const row of rows) { counts[row.status] = row.n; counts.all += row.n; }
  return counts;
}

export function listUserOrders(userId: string, options: { status?: string | null; limit?: number; offset?: number } = {}): { orders: OrderListRow[]; total: number } {
  const db = getDb();
  const limit = Math.min(Math.max(options.limit ?? 15, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);
  const params: Array<string | number> = [userId];
  let where = "WHERE o.user_id = ?";
  if (options.status && options.status !== "all") { where += " AND o.status = ?"; params.push(options.status); }
  const totalRow = db.prepare(`SELECT COUNT(*) AS n FROM orders o ${where}`).get(...params) as { n: number };
  const orders = db.prepare(`SELECT o.id, o.order_code, o.country_code, c.name AS country_name, c.flag AS country_flag, o.service_slug, s.name AS service_name, o.number_type, o.duration_minutes, o.amount_minor, o.currency, o.status, o.failure_reason, o.created_at, o.updated_at, o.activated_at, o.expires_at FROM orders o JOIN countries c ON c.code = o.country_code JOIN services s ON s.slug = o.service_slug ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as OrderListRow[];
  return { orders, total: totalRow.n };
}

export function getWalletSummary(userId: string): { credits: number; debits: number; count: number } {
  const row = getDb().prepare("SELECT COALESCE(SUM(CASE WHEN direction = 'credit' THEN amount_minor ELSE 0 END), 0) AS credits, COALESCE(SUM(CASE WHEN direction = 'debit' THEN amount_minor ELSE 0 END), 0) AS debits, COUNT(*) AS count FROM wallet_transactions WHERE user_id = ?").get(userId) as { credits: number; debits: number; count: number };
  return row;
}

export type ReferralRow = { id: string; referred_name: string; status: string; reward_minor: number; created_at: number; qualified_at: number | null; rewarded_at: number | null };

export function listUserReferrals(userId: string): ReferralRow[] {
  return getDb().prepare("SELECT r.id, u.name AS referred_name, r.status, r.reward_minor, r.created_at, r.qualified_at, r.rewarded_at FROM referrals r JOIN users u ON u.id = r.referred_user_id WHERE r.referrer_id = ? ORDER BY r.created_at DESC LIMIT 100").all(userId) as unknown as ReferralRow[];
}

export type NotificationView = { id: string; title: string; body: string; type: string; link: string | null; read_at: number | null; created_at: number };

export function listUserNotifications(userId: string, limit = 50): NotificationView[] {
  return getDb().prepare("SELECT id, title, body, type, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?").all(userId, limit) as unknown as NotificationView[];
}

export function getUnreadNotificationCount(userId: string): number {
  const row = getDb().prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL").get(userId) as { n: number };
  return row.n;
}

export type SessionView = { id: string; created_at: number; last_seen_at: number; expires_at: number; ip: string | null; user_agent: string | null; current: boolean };

export function listActiveSessions(userId: string, currentSessionId: string): SessionView[] {
  const now = Date.now();
  const rows = getDb().prepare("SELECT id, created_at, last_seen_at, expires_at, ip, user_agent FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC").all(userId, now) as unknown as Omit<SessionView, "current">[];
  return rows.map((row) => ({ ...row, current: row.id === currentSessionId }));
}

export function getActiveNumbersSummary(userId: string): { orders: OrderListRow[]; waiting: OrderListRow[]; now: number; expiringSoon: number } {
  const { orders } = listUserOrders(userId, { status: "active", limit: 100 });
  const { orders: waiting } = listUserOrders(userId, { status: "waiting_provider", limit: 20 });
  const now = Date.now();
  const expiringSoon = orders.filter((order) => order.expires_at && order.expires_at - now <= 24 * 60 * 60 * 1000).length;
  return { orders, waiting, now, expiringSoon };
}

export function getLastPaidDeposit(userId: string): { amount_minor: number; paid_at: number } | null {
  const row = getDb().prepare("SELECT amount_minor, paid_at FROM payments WHERE user_id = ? AND status = 'paid' ORDER BY paid_at DESC LIMIT 1").get(userId) as { amount_minor: number; paid_at: number | null } | undefined;
  if (!row || !row.paid_at) return null;
  return { amount_minor: row.amount_minor, paid_at: row.paid_at };
}
