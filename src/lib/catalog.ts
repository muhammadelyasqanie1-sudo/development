import { getDb, getSettings } from "./db";

export type PublicOffer = { id: string; country_code: string; country_name: string; country_flag: string; service_slug: string; service_name: string; service_icon: string; brand_color: string; provider_id: string; provider_name: string; provider_adapter: string; number_type: "temporary" | "rental"; duration_minutes: number; price_minor: number; currency: string; available_count: number; limitations: string; popularity: number; created_at: number; updated_at: number };

export type OfferFilters = { country?: string; service?: string; type?: string; minPrice?: number; maxPrice?: number; availability?: string; sort?: string; limit?: number; offset?: number };

const OFFER_SELECT = `SELECT o.id, o.country_code, c.name AS country_name, c.flag AS country_flag, o.service_slug, s.name AS service_name, s.icon AS service_icon, s.brand_color, o.provider_id, p.name AS provider_name, p.adapter AS provider_adapter, o.number_type, o.duration_minutes, o.price_minor, o.currency, o.available_count, o.limitations, o.popularity, o.created_at, o.updated_at FROM offers o JOIN countries c ON c.code = o.country_code JOIN services s ON s.slug = o.service_slug JOIN providers p ON p.id = o.provider_id`;

export function listPublicOffers(filters: OfferFilters = {}): { offers: PublicOffer[]; total: number; limit: number; offset: number } {
  const db = getDb();
  const where: string[] = ["o.status = 'active'", "p.enabled = 1"];
  const params: Array<string | number> = [];
  if (filters.country) { where.push("o.country_code = ?"); params.push(filters.country.toUpperCase()); }
  if (filters.service) { where.push("o.service_slug = ?"); params.push(filters.service); }
  if (filters.type && ["temporary", "rental"].includes(filters.type)) { where.push("o.number_type = ?"); params.push(filters.type); }
  if (filters.minPrice !== undefined) { where.push("o.price_minor >= ?"); params.push(filters.minPrice); }
  if (filters.maxPrice !== undefined) { where.push("o.price_minor <= ?"); params.push(filters.maxPrice); }
  if (filters.availability !== "all") { where.push("o.available_count > 0"); }
  let orderBy = "o.popularity DESC, o.price_minor ASC";
  switch (filters.sort) { case "price_asc": orderBy = "o.price_minor ASC, o.popularity DESC"; break; case "price_desc": orderBy = "o.price_minor DESC, o.popularity DESC"; break; case "newest": orderBy = "o.created_at DESC"; break; default: break; }
  const limit = Math.min(Math.max(filters.limit ?? 12, 1), 48);
  const offset = Math.max(filters.offset ?? 0, 0);
  const whereSql = `WHERE ${where.join(" AND ")}`;
  const totalRow = db.prepare(`SELECT COUNT(*) AS n FROM offers o JOIN providers p ON p.id = o.provider_id ${whereSql}`).get(...params) as { n: number };
  const offers = db.prepare(`${OFFER_SELECT} ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`).all(...params, limit, offset) as unknown as PublicOffer[];
  return { offers, total: totalRow.n, limit, offset };
}

export function getPublicOffer(id: string): PublicOffer | null { return (getDb().prepare(`${OFFER_SELECT} WHERE o.id = ? AND o.status = 'active' AND p.enabled = 1`).get(id) as unknown as PublicOffer | undefined) || null; }

export function getRelatedOffers(offer: PublicOffer, limit = 4): PublicOffer[] { return getDb().prepare(`${OFFER_SELECT} WHERE o.status = 'active' AND p.enabled = 1 AND o.id <> ? AND (o.country_code = ? OR o.service_slug = ?) ORDER BY (o.country_code = ?) DESC, o.popularity DESC LIMIT ?`).all(offer.id, offer.country_code, offer.service_slug, offer.country_code, limit) as unknown as PublicOffer[]; }

export type CountryWithStats = { code: string; name: string; dial_code: string; flag: string; region: string; description: string; sort_order: number; live_offers: number; min_price_minor: number | null };

export function listCountriesWithStats(onlyWithOffers = false): CountryWithStats[] { const having = onlyWithOffers ? "HAVING live_offers > 0" : ""; return getDb().prepare(`SELECT c.code, c.name, c.dial_code, c.flag, c.region, c.description, c.sort_order, COUNT(o.id) AS live_offers, MIN(o.price_minor) AS min_price_minor FROM countries c LEFT JOIN offers o ON o.country_code = c.code AND o.status = 'active' AND o.available_count > 0 AND o.provider_id IN (SELECT id FROM providers WHERE enabled = 1) WHERE c.active = 1 GROUP BY c.code ${having} ORDER BY c.sort_order ASC, c.name ASC`).all() as unknown as CountryWithStats[]; }

export function getCountryByCode(code: string): CountryWithStats | null { return (getDb().prepare(`SELECT c.code, c.name, c.dial_code, c.flag, c.region, c.description, c.sort_order, COUNT(o.id) AS live_offers, MIN(o.price_minor) AS min_price_minor FROM countries c LEFT JOIN offers o ON o.country_code = c.code AND o.status = 'active' AND o.available_count > 0 AND o.provider_id IN (SELECT id FROM providers WHERE enabled = 1) WHERE c.code = ? AND c.active = 1 GROUP BY c.code`).get(code.toUpperCase()) as unknown as CountryWithStats | undefined) || null; }

export type ServiceWithStats = { slug: string; name: string; category: string; description: string; icon: string; brand_color: string; restrictions: string; terms: string; popularity: number; live_offers: number; countries: number; min_price_minor: number | null };

export function listServicesWithStats(): ServiceWithStats[] { return getDb().prepare(`SELECT s.slug, s.name, s.category, s.description, s.icon, s.brand_color, s.restrictions, s.terms, s.popularity, COUNT(o.id) AS live_offers, COUNT(DISTINCT o.country_code) AS countries, MIN(o.price_minor) AS min_price_minor FROM services s LEFT JOIN offers o ON o.service_slug = s.slug AND o.status = 'active' AND o.available_count > 0 AND o.provider_id IN (SELECT id FROM providers WHERE enabled = 1) WHERE s.active = 1 GROUP BY s.slug ORDER BY s.popularity DESC, s.name ASC`).all() as unknown as ServiceWithStats[]; }

export function getServiceBySlug(slug: string): ServiceWithStats | null { return (getDb().prepare(`SELECT s.slug, s.name, s.category, s.description, s.icon, s.brand_color, s.restrictions, s.terms, s.popularity, COUNT(o.id) AS live_offers, COUNT(DISTINCT o.country_code) AS countries, MIN(o.price_minor) AS min_price_minor FROM services s LEFT JOIN offers o ON o.service_slug = s.slug AND o.status = 'active' AND o.available_count > 0 AND o.provider_id IN (SELECT id FROM providers WHERE enabled = 1) WHERE s.slug = ? AND s.active = 1 GROUP BY s.slug`).get(slug) as unknown as ServiceWithStats | undefined) || null; }

export function listPublishedFaqs(limit?: number): { id: string; question: string; answer: string; category: string }[] { const db = getDb(); const sql = "SELECT id, question, answer, category FROM faqs WHERE published = 1 ORDER BY sort_order ASC, created_at ASC"; if (limit) return db.prepare(`${sql} LIMIT ?`).all(limit) as unknown as { id: string; question: string; answer: string; category: string }[]; return db.prepare(sql).all() as unknown as { id: string; question: string; answer: string; category: string }[]; }

export function getLegalPage(slug: string): { slug: string; title: string; body: string; updated_at: number } | null { return (getDb().prepare("SELECT slug, title, body, updated_at FROM legal_pages WHERE slug = ?").get(slug) as unknown as { slug: string; title: string; body: string; updated_at: number } | undefined) || null; }

export type TestimonialView = { id: string; rating: number; body: string; created_at: number; customer_name: string; service_name: string; country_flag: string };

export function listApprovedTestimonials(limit = 6): TestimonialView[] { return getDb().prepare(`SELECT t.id, t.rating, t.body, t.created_at, u.name AS customer_name, s.name AS service_name, c.flag AS country_flag FROM testimonials t JOIN users u ON u.id = t.user_id JOIN orders o ON o.id = t.order_id JOIN services s ON s.slug = o.service_slug JOIN countries c ON c.code = o.country_code WHERE t.status = 'approved' AND o.status = 'completed' ORDER BY t.created_at DESC LIMIT ?`).all(limit) as unknown as TestimonialView[]; }

export type PublicStats = { countries: number; services: number; liveOffers: number; completedOrders: number; activeOrders: number; verifiedReviews: number; enabledProviders: number; customers: number };

export function getPublicStats(): PublicStats { const db = getDb(); const one = (sql: string) => (db.prepare(sql).get() as { n: number }).n; return { countries: one("SELECT COUNT(*) AS n FROM countries WHERE active = 1"), services: one("SELECT COUNT(*) AS n FROM services WHERE active = 1"), liveOffers: one("SELECT COUNT(*) AS n FROM offers o JOIN providers p ON p.id = o.provider_id WHERE o.status = 'active' AND o.available_count > 0 AND p.enabled = 1"), completedOrders: one("SELECT COUNT(*) AS n FROM orders WHERE status = 'completed'"), activeOrders: one("SELECT COUNT(*) AS n FROM orders WHERE status = 'active'"), verifiedReviews: one("SELECT COUNT(*) AS n FROM testimonials WHERE status = 'approved'"), enabledProviders: one("SELECT COUNT(*) AS n FROM providers WHERE enabled = 1"), customers: one("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'") }; }

export function getPublicSettings() { const settings = getSettings(); return { siteName: settings.site_name || "Vantel", announcement: settings.announcement || "", supportEmail: settings.support_email || "", maintenance: settings.maintenance_mode === "1", referralEnabled: settings.referral_enabled === "1", referralRewardMinor: Number.parseInt(settings.referral_reward_minor || "0", 10) || 0 }; }
