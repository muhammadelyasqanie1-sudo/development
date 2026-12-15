import { getDb } from "./db";

export function getAdminMetrics() {
  const db = getDb();
  const one = (sql: string) => (db.prepare(sql).get() as { n: number | null }).n || 0;
  const orderCounts: Record<string, number> = {};
  for (const row of db.prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status").all() as { status: string; n: number }[]) {
    orderCounts[row.status] = row.n;
  }
  return {
    users: one("SELECT COUNT(*) AS n FROM users"),
    admins: one("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'"),
    supportStaff: one("SELECT COUNT(*) AS n FROM users WHERE role = 'support'"),
    liveOffers: one("SELECT COUNT(*) AS n FROM offers o JOIN providers p ON p.id = o.provider_id WHERE o.status = 'active' AND o.available_count > 0 AND p.enabled = 1"),
    totalOffers: one("SELECT COUNT(*) AS n FROM offers"),
    enabledProviders: one("SELECT COUNT(*) AS n FROM providers WHERE enabled = 1"),
    pendingRefunds: one("SELECT COUNT(*) AS n FROM refunds WHERE status = 'requested'"),
    openTickets: one("SELECT COUNT(*) AS n FROM support_tickets WHERE status IN ('open','in_progress','waiting_customer')"),
    pendingReviews: one("SELECT COUNT(*) AS n FROM testimonials WHERE status = 'pending'"),
    completedOrders: one("SELECT COUNT(*) AS n FROM orders WHERE status = 'completed'"),
    activeOrders: one("SELECT COUNT(*) AS n FROM orders WHERE status = 'active'"),
    waitingProvider: one("SELECT COUNT(*) AS n FROM orders WHERE status = 'waiting_provider'"),
    orderCounts,
    grossPurchasedMinor: one("SELECT COALESCE(SUM(amount_minor), 0) AS n FROM orders WHERE status IN ('active','completed','expired')"),
    depositsPaidMinor: one("SELECT COALESCE(SUM(amount_minor), 0) AS n FROM payments WHERE status = 'paid'"),
    refundsCompletedMinor: one("SELECT COALESCE(SUM(amount_minor), 0) AS n FROM refunds WHERE status = 'completed'"),
  };
}

export type AdminOrderRow = { id: string; order_code: string; user_name: string; user_email: string; country_code: string; country_name: string; country_flag: string; service_slug: string; service_name: string; provider_id: string; number_type: string; duration_minutes: number; amount_minor: number; currency: string; status: string; failure_reason: string | null; created_at: number; updated_at: number; expires_at: number | null };

const ORDER_STATUSES = ["all", "processing", "waiting_provider", "active", "completed", "expired", "refund_pending", "refunded", "cancelled", "failed"];

export function isOrderStatus(value: string): boolean { return ORDER_STATUSES.includes(value); }

export function listAdminOrders(options: { status?: string; q?: string; limit?: number; offset?: number } = {}): { orders: AdminOrderRow[]; total: number } {
  const db = getDb();
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);
  const params: Array<string | number> = [];
  const where: string[] = ["1 = 1"];
  if (options.status && options.status !== "all" && isOrderStatus(options.status)) { where.push("o.status = ?"); params.push(options.status); }
  if (options.q) { where.push("(o.order_code LIKE ? OR u.email LIKE ? OR u.name LIKE ? OR o.phone_number_enc IS NOT NULL AND o.order_code LIKE ?)"); const like = `%${options.q.slice(0, 80)}%`; params.push(like, like, like, like); }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM orders o JOIN users u ON u.id = o.user_id ${whereSql}`).get(...params) as { n: number }).n;
  const orders = db.prepare(`SELECT o.id, o.order_code, u.name AS user_name, u.email AS user_email, o.country_code, c.name AS country_name, c.flag AS country_flag, o.service_slug, s.name AS service_name, o.provider_id, o.number_type, o.duration_minutes, o.amount_minor, o.currency, o.status, o.failure_reason, o.created_at, o.updated_at, o.expires_at FROM orders o JOIN users u ON u.id = o.user_id JOIN countries c ON c.code = o.country_code JOIN services s ON s.slug = o.service_slug ${whereSql} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as AdminOrderRow[];
  return { orders, total };
}

export type AdminUserRow = { id: string; name: string; email: string; role: string; status: string; email_verified_at: number | null; twofa_enabled: number; referral_code: string; created_at: number; balance_minor: number; order_count: number };

export function listAdminUsers(options: { q?: string; role?: string; limit?: number; offset?: number } = {}): { users: AdminUserRow[]; total: number } {
  const db = getDb();
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);
  const where: string[] = ["1 = 1"];
  const params: Array<string | number> = [];
  if (options.q) { where.push("(u.email LIKE ? OR u.name LIKE ? OR u.referral_code LIKE ? OR u.id = ?)"); const like = `%${options.q.slice(0, 80)}%`; params.push(like, like, like, options.q.trim()); }
  if (options.role && ["customer", "support", "admin"].includes(options.role)) { where.push("u.role = ?"); params.push(options.role); }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM users u ${whereSql}`).get(...params) as { n: number }).n;
  const users = db.prepare(`SELECT u.id, u.name, u.email, u.role, u.status, u.email_verified_at, u.twofa_enabled, u.referral_code, u.created_at, COALESCE(w.balance_minor, 0) AS balance_minor, (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count FROM users u LEFT JOIN wallets w ON w.user_id = u.id ${whereSql} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as AdminUserRow[];
  return { users, total };
}

export type AdminOfferRow = { id: string; country_code: string; country_name: string; country_flag: string; service_slug: string; service_name: string; provider_id: string; provider_name: string; number_type: "temporary" | "rental"; duration_minutes: number; price_minor: number; cost_minor: number; currency: string; status: "active" | "paused"; available_count: number; limitations: string; external_ref: string | null; created_at: number; updated_at: number };

export function listAdminOffers(): AdminOfferRow[] {
  return getDb().prepare(`SELECT o.id, o.country_code, c.name AS country_name, c.flag AS country_flag, o.service_slug, s.name AS service_name, o.provider_id, p.name AS provider_name, o.number_type, o.duration_minutes, o.price_minor, o.cost_minor, o.currency, o.status, o.available_count, o.limitations, o.external_ref, o.created_at, o.updated_at FROM offers o JOIN countries c ON c.code = o.country_code JOIN services s ON s.slug = o.service_slug JOIN providers p ON p.id = o.provider_id ORDER BY o.updated_at DESC, o.created_at DESC`).all() as unknown as AdminOfferRow[];
}

export type AdminProviderRow = { id: string; name: string; adapter: string; enabled: number; health_status: string; last_checked_at: number | null; last_error: string | null };

export function listProviders(): AdminProviderRow[] {
  return getDb().prepare("SELECT id, name, adapter, enabled, health_status, last_checked_at, last_error FROM providers ORDER BY id ASC").all() as unknown as AdminProviderRow[];
}

export type AdminCountryRow = { code: string; name: string; dial_code: string; flag: string; region: string; description: string; active: number; sort_order: number; offer_count: number };

export function listAdminCountries(): AdminCountryRow[] {
  return getDb().prepare(`SELECT c.code, c.name, c.dial_code, c.flag, c.region, c.description, c.active, c.sort_order, (SELECT COUNT(*) FROM offers o WHERE o.country_code = c.code) AS offer_count FROM countries c ORDER BY c.sort_order ASC, c.name ASC`).all() as unknown as AdminCountryRow[];
}

export type AdminServiceRow = { slug: string; name: string; category: string; description: string; icon: string; brand_color: string; restrictions: string; terms: string; active: number; popularity: number; offer_count: number };

export function listAdminServices(): AdminServiceRow[] {
  return getDb().prepare(`SELECT s.slug, s.name, s.category, s.description, s.icon, s.brand_color, s.restrictions, s.terms, s.active, s.popularity, (SELECT COUNT(*) FROM offers o WHERE o.service_slug = s.slug) AS offer_count FROM services s ORDER BY s.popularity DESC, s.name ASC`).all() as unknown as AdminServiceRow[];
}

export type AdminTicketRow = { id: string; ticket_code: string; subject: string; category: string; priority: string; status: string; created_at: number; updated_at: number; user_name: string; user_email: string; message_count: number };

export function listAdminTickets(options: { status?: string; limit?: number; offset?: number } = {}): { tickets: AdminTicketRow[]; total: number } {
  const db = getDb();
  const limit = Math.min(Math.max(options.limit ?? 30, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);
  const where: string[] = ["1 = 1"];
  const params: Array<string | number> = [];
  if (options.status && options.status !== "all") { where.push("t.status = ?"); params.push(options.status); }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM support_tickets t ${whereSql}`).get(...params) as { n: number }).n;
  const tickets = db.prepare(`SELECT t.id, t.ticket_code, t.subject, t.category, t.priority, t.status, t.created_at, t.updated_at, u.name AS user_name, u.email AS user_email, (SELECT COUNT(*) FROM ticket_messages m WHERE m.ticket_id = t.id) AS message_count FROM support_tickets t JOIN users u ON u.id = t.user_id ${whereSql} ORDER BY CASE WHEN t.status IN ('open','in_progress') THEN 0 ELSE 1 END, t.updated_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as AdminTicketRow[];
  return { tickets, total };
}

export type AdminRefundRow = { id: string; order_id: string; order_code: string; user_name: string; user_email: string; amount_minor: number; currency: string; status: string; reason: string; admin_note: string | null; created_at: number; processed_at: number | null };

export function listAdminRefunds(): AdminRefundRow[] {
  return getDb().prepare(`SELECT r.id, r.order_id, o.order_code, u.name AS user_name, u.email AS user_email, r.amount_minor, o.currency, r.status, r.reason, r.admin_note, r.created_at, r.processed_at FROM refunds r JOIN orders o ON o.id = r.order_id JOIN users u ON u.id = r.user_id ORDER BY CASE WHEN r.status = 'requested' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 100`).all() as unknown as AdminRefundRow[];
}

export type AdminPaymentRow = { id: string; user_name: string; user_email: string; provider: string; provider_payment_id: string | null; amount_minor: number; currency: string; status: string; checkout_url: string | null; created_at: number; paid_at: number | null; failed_at: number | null };

export function listAdminPayments(limit = 60): AdminPaymentRow[] {
  return getDb().prepare(`SELECT p.id, u.name AS user_name, u.email AS user_email, p.provider, p.provider_payment_id, p.amount_minor, p.currency, p.status, p.checkout_url, p.created_at, p.paid_at, p.failed_at FROM payments p JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC LIMIT ?`).all(limit) as unknown as AdminPaymentRow[];
}

export type AdminLedgerRow = { id: string; user_name: string; user_email: string; type: string; direction: string; amount_minor: number; balance_after_minor: number; currency: string; reference: string; description: string; created_at: number };

export function listAdminLedger(options: { q?: string; limit?: number; offset?: number } = {}): { rows: AdminLedgerRow[]; total: number } {
  const db = getDb();
  const limit = Math.min(Math.max(options.limit ?? 30, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);
  const where: string[] = ["1 = 1"];
  const params: Array<string | number> = [];
  if (options.q) { where.push("(t.reference LIKE ? OR t.description LIKE ? OR u.email LIKE ? OR u.name LIKE ?)"); const like = `%${options.q.slice(0, 80)}%`; params.push(like, like, like, like); }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM wallet_transactions t JOIN users u ON u.id = t.user_id ${whereSql}`).get(...params) as { n: number }).n;
  const rows = db.prepare(`SELECT t.id, u.name AS user_name, u.email AS user_email, t.type, t.direction, t.amount_minor, t.balance_after_minor, t.currency, t.reference, t.description, t.created_at FROM wallet_transactions t JOIN users u ON u.id = t.user_id ${whereSql} ORDER BY t.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as AdminLedgerRow[];
  return { rows, total };
}

export type AdminFaqRow = { id: string; question: string; answer: string; category: string; sort_order: number; published: number; updated_at: number };

export function listAdminFaqs(): AdminFaqRow[] {
  return getDb().prepare("SELECT id, question, answer, category, sort_order, published, updated_at FROM faqs ORDER BY sort_order ASC, created_at ASC").all() as unknown as AdminFaqRow[];
}

export type AdminLegalRow = { slug: string; title: string; body: string; updated_at: number };

export function listAdminLegal(): AdminLegalRow[] {
  return getDb().prepare("SELECT slug, title, body, updated_at FROM legal_pages ORDER BY slug ASC").all() as unknown as AdminLegalRow[];
}

export type AdminTestimonialRow = { id: string; rating: number; body: string; status: string; created_at: number; user_name: string; user_email: string; order_code: string; service_name: string; country_flag: string };

export function listAdminTestimonials(): AdminTestimonialRow[] {
  return getDb().prepare(`SELECT t.id, t.rating, t.body, t.status, t.created_at, u.name AS user_name, u.email AS user_email, o.order_code, s.name AS service_name, c.flag AS country_flag FROM testimonials t JOIN users u ON u.id = t.user_id JOIN orders o ON o.id = t.order_id JOIN services s ON s.slug = o.service_slug JOIN countries c ON c.code = o.country_code ORDER BY CASE WHEN t.status = 'pending' THEN 0 ELSE 1 END, t.created_at DESC LIMIT 100`).all() as unknown as AdminTestimonialRow[];
}

export type AdminAuditRow = { id: string; actor_name: string | null; actor_email: string | null; actor_role: string | null; action: string; entity_type: string; entity_id: string | null; metadata_json: string; ip: string | null; created_at: number };

export function listAuditLogs(options: { q?: string; limit?: number; offset?: number } = {}): { rows: AdminAuditRow[]; total: number } {
  const db = getDb();
  const limit = Math.min(Math.max(options.limit ?? 40, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);
  const where: string[] = ["1 = 1"];
  const params: Array<string | number> = [];
  if (options.q) { where.push("(a.action LIKE ? OR a.entity_type LIKE ? OR a.entity_id LIKE ? OR u.email LIKE ? OR u.name LIKE ?)"); const like = `%${options.q.slice(0, 80)}%`; params.push(like, like, like, like, like); }
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id ${whereSql}`).get(...params) as { n: number }).n;
  const rows = db.prepare(`SELECT a.id, u.name AS actor_name, u.email AS actor_email, a.actor_role, a.action, a.entity_type, a.entity_id, a.metadata_json, a.ip, a.created_at FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id ${whereSql} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as AdminAuditRow[];
  return { rows, total };
}
