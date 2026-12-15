import type { DatabaseSync } from "node:sqlite";
import { getDb, getSetting, withTx } from "./db";
import { DomainError } from "./errors";
import { decryptText, encryptText, maskPhone, uuid } from "./security";
import { creditWalletTx, debitWalletTx } from "./wallet";
import { getProviderAdapter, type ProviderMessage, type ProviderOffer, type ProviderOrder } from "./providers";

export type OrderRow = {
  id: string;
  order_code: string;
  user_id: string;
  offer_id: string | null;
  provider_id: string;
  country_code: string;
  service_slug: string;
  number_type: "temporary" | "rental";
  duration_minutes: number;
  amount_minor: number;
  currency: string;
  status: string;
  previous_status: string | null;
  provider_order_id: string | null;
  phone_number_enc: string | null;
  provider_status: string | null;
  failure_reason: string | null;
  idempotency_key: string;
  metadata_json: string;
  created_at: number;
  updated_at: number;
  activated_at: number | null;
  expires_at: number | null;
  cancelled_at: number | null;
  refunded_at: number | null;
};

type OfferRow = {
  id: string;
  country_code: string;
  service_slug: string;
  provider_id: string;
  provider_adapter: string;
  provider_enabled: number;
  provider_health: string;
  number_type: "temporary" | "rental";
  duration_minutes: number;
  price_minor: number;
  currency: string;
  status: string;
  available_count: number;
  limitations: string;
  external_ref: string | null;
  country_name: string;
  country_flag: string;
  service_name: string;
};

export type OrderEvent = {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  message: string;
  actorType: string;
  createdAt: number;
};

export type OrderMessageView = {
  id: string;
  sender: string;
  body: string;
  code: string | null;
  receivedAt: number;
  expiresAt: number;
};

export type OrderDetail = {
  id: string;
  orderCode: string;
  userId: string;
  offerId: string | null;
  providerId: string;
  providerName: string;
  countryCode: string;
  countryName: string;
  countryFlag: string;
  serviceSlug: string;
  serviceName: string;
  numberType: "temporary" | "rental";
  durationMinutes: number;
  amountMinor: number;
  currency: string;
  status: string;
  providerStatus: string | null;
  phoneNumber: string | null;
  failureReason: string | null;
  createdAt: number;
  updatedAt: number;
  activatedAt: number | null;
  expiresAt: number | null;
  cancelledAt: number | null;
  refundedAt: number | null;
  events: OrderEvent[];
  messages: OrderMessageView[];
  messageCount: number;
  refund: { id: string; status: string; reason: string; adminNote: string | null; createdAt: number; processedAt: number | null } | null;
  testimonial: { id: string; rating: number; body: string; status: string } | null;
  canCancel: boolean;
  canRefund: boolean;
  canReview: boolean;
};

const TRANSITIONS: Record<string, string[]> = {
  pending: ["processing", "cancelled", "failed"],
  processing: ["waiting_provider", "active", "failed"],
  waiting_provider: ["active", "cancelled", "failed"],
  active: ["completed", "expired", "refund_pending"],
  completed: ["refund_pending"],
  expired: ["refund_pending"],
  refund_pending: ["refunded", "active", "completed", "expired"],
  failed: [],
  cancelled: [],
  refunded: [],
};

const ORDER_UPDATE_FIELDS = new Set([
  "previous_status",
  "provider_order_id",
  "after_phone_number_enc",
  "phone_number_enc",
  "provider_status",
  "failure_reason",
  "activated_at",
  "expires_at",
  "cancelled_at",
  "refunded_at",
]);

export function orderRow(id: string): OrderRow | undefined {
  return getDb().prepare("SELECT * FROM orders WHERE id = ?").get(id) as unknown as OrderRow | undefined;
}

function generateOrderCode(db: DatabaseSync): string {
  for (let i = 0; i < 10; i += 1) {
    const code = `VN-${uuid().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
    const exists = db.prepare("SELECT 1 AS x FROM orders WHERE order_code = ?").get(code);
    if (!exists) return code;
  }
  throw new DomainError("ORDER_CODE_FAILED", "Could not allocate an order reference.", 500);
}

function insertEventTx(
  db: DatabaseSync,
  orderId: string,
  fromStatus: string | null,
  toStatus: string,
  message: string,
  actorType: "system" | "customer" | "admin" | "provider" = "system",
  actorId?: string | null,
) {
  db.prepare(
    `INSERT INTO order_events (id, order_id, from_status, to_status, message, actor_type, actor_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(uuid(), orderId, fromStatus, toStatus, message, actorType, actorId || null, Date.now());
}

function notifyTx(db: DatabaseSync, userId: string, title: string, body: string, type = "info", link: string | null = null) {
  db.prepare(
    "INSERT INTO notifications (id, user_id, title, body, type, link, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(uuid(), userId, title, body, type, link, Date.now());
}

function normalizeUpdateFields(fields: Record<string, string | number | null>): { columns: string[]; values: Array<string | number | null> } {
  const columns: string[] = [];
  const values: Array<string | number | null> = [];
  for (const [key, value] of Object.entries(fields)) {
    if (key === "after_phone_number_enc") continue;
    if (!ORDER_UPDATE_FIELDS.has(key)) continue;
    columns.push(key);
    values.push(value);
  }
  return { columns, values };
}

function transitionOrderTx(
  db: DatabaseSync,
  orderId: string,
  to: string,
  options: {
    actorType?: "system" | "customer" | "admin" | "provider";
    actorId?: string | null;
    message: string;
    fields?: Record<string, string | number | null>;
  },
): OrderRow {
  const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow | undefined;
  if (!row) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
  const allowed = TRANSITIONS[row.status] || [];
  if (!allowed.includes(to)) {
    throw new DomainError("INVALID_TRANSITION", `Order cannot move from ${row.status} to ${to}.`, 409);
  }
  const now = Date.now();
  const { columns, values } = normalizeUpdateFields(options.fields || {});
  const setSql = ["status = ?", "updated_at = ?", ...columns.map((c) => `${c} = ?`)].join(", ");
  db.prepare(`UPDATE orders SET ${setSql} WHERE id = ?`).run(to, now, ...values, orderId);
  insertEventTx(db, orderId, row.status, to, options.message, options.actorType || "system", options.actorId);
  return db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow;
}

function offerForOrder(offerId: string): OfferRow | undefined {
  return getDb()
    .prepare(
      `SELECT o.*, p.adapter AS provider_adapter, p.enabled AS provider_enabled, p.health_status AS provider_health,
              c.name AS country_name, c.flag AS country_flag, s.name AS service_name
       FROM offers o
       JOIN providers p ON p.id = o.provider_id
       JOIN countries c ON c.code = o.country_code
       JOIN services s ON s.slug = o.service_slug
       WHERE o.id = ?`,
    )
    .get(offerId) as unknown as OfferRow | undefined;
}

function providerOfferFrom(offer: OfferRow): ProviderOffer {
  return {
    id: offer.id,
    countryCode: offer.country_code,
    serviceSlug: offer.service_slug,
    numberType: offer.number_type,
    durationMinutes: offer.duration_minutes,
    priceMinor: offer.price_minor,
    currency: offer.currency,
    availableCount: offer.available_count,
    limitations: offer.limitations,
    externalRef: offer.external_ref,
  };
}

function providerOrderFrom(order: OrderRow): ProviderOrder {
  return {
    id: order.id,
    orderCode: order.order_code,
    status: order.status,
    countryCode: order.country_code,
    providerOrderId: order.provider_order_id,
    phoneNumber: order.phone_number_enc ? decryptText(order.phone_number_enc) : null,
    activatedAt: order.activated_at,
    expiresAt: order.expires_at,
  };
}

export function qualifyReferralTx(db: DatabaseSync, userId: string) {
  if (getSetting("referral_enabled", "1") !== "1") return;
  const referral = db.prepare("SELECT * FROM referrals WHERE referred_user_id = ? AND status = 'pending'").get(userId) as
    | { id: string; referrer_id: string; referred_user_id: string }
    | undefined;
  if (!referral || referral.referrer_id === userId) return;
  const now = Date.now();
  const reward = Number.parseInt(getSetting("referral_reward_minor", "100"), 10) || 0;
  if (reward > 0) {
    creditWalletTx(db, {
      userId: referral.referrer_id,
      amountMinor: reward,
      type: "referral_reward",
      reference: `referral:${referral.id}`,
      description: "Referral reward for a first paid activation",
    });
  }
  db.prepare(
    "UPDATE referrals SET status = ?, reward_minor = ?, qualified_at = ?, rewarded_at = ? WHERE id = ? AND status = 'pending'",
  ).run(reward > 0 ? "rewarded" : "qualified", reward, now, reward > 0 ? now : null, referral.id);
  notifyTx(db, referral.referrer_id, "Referral reward credited", `A referral completed a first paid activation. ${reward > 0 ? `$${(reward / 100).toFixed(2)} was added to your wallet.` : "The referral is now qualified."}`, "success", "/dashboard/referrals");
}

export type CreateOrderResult = { order: OrderRow; replayed: boolean; failureMessage?: string };

export async function createOrder(input: {
  userId: string;
  offerId: string;
  idempotencyKey: string;
  expectedPriceMinor?: number;
}): Promise<CreateOrderResult> {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM orders WHERE user_id = ? AND idempotency_key = ?")
    .get(input.userId, input.idempotencyKey) as unknown as OrderRow | undefined;
  if (existing) return { order: existing, replayed: true };

  const offer = offerForOrder(input.offerId);
  if (!offer) throw new DomainError("OFFER_NOT_FOUND", "This offer no longer exists.", 404);
  if (offer.status !== "active" || offer.available_count <= 0) {
    throw new DomainError("NO_INVENTORY", "This offer is sold out or paused.", 409);
  }
  if (Number(offer.provider_enabled) !== 1) {
    throw new DomainError("PROVIDER_UNAVAILABLE", "The provider for this offer is not enabled.", 503);
  }
  if (input.expectedPriceMinor !== undefined && input.expectedPriceMinor !== offer.price_minor) {
    throw new DomainError("PRICE_CHANGED", "The price changed. Review the new price before buying.", 409);
  }
  const adapter = getProviderAdapter(offer.provider_adapter);
  if (!adapter.isConfigured()) {
    throw new DomainError("PROVIDER_NOT_CONFIGURED", "The provider for this offer is not configured. Live inventory is unavailable.", 503);
  }
  if (!(await adapter.checkAvailability(providerOfferFrom(offer))).available) {
    throw new DomainError("NO_INVENTORY", "The provider no longer has this number available.", 409);
  }

  const maxActive = Number.parseInt(getSetting("max_active_orders_per_user", "10"), 10) || 10;
  const activeCount = db
    .prepare("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status IN ('processing','waiting_provider','active','refund_pending')")
    .get(input.userId) as { n: number };
  if (activeCount.n >= maxActive) {
    throw new DomainError("ORDER_LIMIT", `You can have at most ${maxActive} open orders at a time.`, 409);
  }

  const orderId = `ord_${uuid()}`;
  let orderCode = "";
  let debited = false;

  withTx((tx) => {
    const replay = tx.prepare("SELECT * FROM orders WHERE user_id = ? AND idempotency_key = ?").get(input.userId, input.idempotencyKey) as unknown as OrderRow | undefined;
    if (replay) {
      orderCode = replay.order_code;
      return;
    }
    const fresh = offerForOrder(input.offerId);
    if (!fresh || fresh.status !== "active" || fresh.available_count <= 0) {
      throw new DomainError("NO_INVENTORY", "This offer just sold out.", 409);
    }
    if (fresh.price_minor !== offer.price_minor) {
      throw new DomainError("PRICE_CHANGED", "The price changed. Review the new price before buying.", 409);
    }
    const stock = tx.prepare("UPDATE offers SET available_count = available_count - 1, updated_at = ? WHERE id = ? AND available_count > 0").run(Date.now(), fresh.id);
    if (Number(stock.changes) !== 1) throw new DomainError("NO_INVENTORY", "This offer just sold out.", 409);
    orderCode = generateOrderCode(tx);
    tx.prepare(
      `INSERT INTO orders
        (id, order_code, user_id, offer_id, provider_id, country_code, service_slug, number_type, duration_minutes,
         amount_minor, currency, status, idempotency_key, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'processing', ?, ?, ?)`,
    ).run(
      orderId,
      orderCode,
      input.userId,
      fresh.id,
      fresh.provider_id,
      fresh.country_code,
      fresh.service_slug,
      fresh.number_type,
      fresh.duration_minutes,
      fresh.price_minor,
      fresh.currency,
      input.idempotencyKey,
      Date.now(),
      Date.now(),
    );
    debitWalletTx(tx, {
      userId: input.userId,
      amountMinor: fresh.price_minor,
      type: "purchase",
      reference: `order_purchase:${orderId}`,
      description: `Order ${orderCode} · ${fresh.service_name} · ${fresh.country_name}`,
      orderId,
    });
    debited = true;
    insertEventTx(tx, orderId, null, "processing", "Payment received from wallet. Contacting the provider.", "system");
  });

  const replayAfter = db.prepare("SELECT * FROM orders WHERE user_id = ? AND idempotency_key = ?").get(input.userId, input.idempotencyKey) as unknown as OrderRow | undefined;
  if (replayAfter && replayAfter.id !== orderId) return { order: replayAfter, replayed: true };
  if (!debited) {
    const row = orderRow(orderId);
    if (row) return { order: row, replayed: true };
  }

  let current = orderRow(orderId) as OrderRow;
  try {
    const result = await adapter.reserve(providerOfferFrom(offer), providerOrderFrom(current));
    if (result.status === "active" && result.phoneNumber) {
      const now = Date.now();
      current = withTx((tx) => {
        const updated = transitionOrderTx(tx, orderId, "active", {
          actorType: "provider",
          message: result.message || "Provider assigned the number.",
          fields: {
            provider_order_id: result.providerOrderId,
            phone_number_enc: encryptText(result.phoneNumber as string),
            provider_status: result.providerStatus,
            activated_at: now,
            expires_at: now + offer.duration_minutes * 60_000,
          },
        });
        qualifyReferralTx(tx, input.userId);
        notifyTx(tx, input.userId, "Number is active", `Order ${current.order_code} is active. Open the order to see your number.`, "success", `/dashboard/orders/${orderId}`);
        return updated;
      });
    } else {
      current = withTx((tx) => {
        const updated = transitionOrderTx(tx, orderId, "waiting_provider", {
          actorType: "system",
          message: result.message || "Waiting for the provider to assign a number.",
          fields: { provider_order_id: result.providerOrderId, provider_status: result.providerStatus },
        });
        notifyTx(tx, input.userId, "Order is waiting for the provider", `Order ${current.order_code} was paid. We will show the number as soon as it is assigned.`, "info", `/dashboard/orders/${orderId}`);
        return updated;
      });
    }
    return { order: current, replayed: false };
  } catch (error) {
    if (!(error instanceof DomainError)) console.error("Provider reservation failed:", error);
    const message = error instanceof DomainError ? error.message : "The provider request failed.";
    current = withTx((tx) => {
      const failed = transitionOrderTx(tx, orderId, "failed", {
        actorType: "provider",
        message: `Provider could not supply the number: ${message}`,
        fields: { failure_reason: message, provider_status: "reserve_failed" },
      });
      creditWalletTx(tx, {
        userId: input.userId,
        amountMinor: offer.price_minor,
        type: "refund",
        reference: `order_refund:${orderId}`,
        description: `Automatic refund for failed order ${current.order_code}`,
        orderId,
      });
      tx.prepare("UPDATE offers SET available_count = available_count + 1, updated_at = ? WHERE id = ?").run(Date.now(), offer.id);
      notifyTx(tx, input.userId, "Order failed and was refunded", `Order ${current.order_code} could not be fulfilled. $${(offer.price_minor / 100).toFixed(2)} was returned to your wallet.`, "danger", `/dashboard/orders/${orderId}`);
      return failed;
    });
    return { order: current, replayed: false, failureMessage: message };
  }
}

export function getOrderDetail(orderId: string, viewer: { id: string; role: string }): OrderDetail | null {
  expireDueOrders();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT o.*, c.name AS country_name, c.flag AS country_flag, s.name AS service_name, p.name AS provider_name
       FROM orders o
       JOIN countries c ON c.code = o.country_code
       JOIN services s ON s.slug = o.service_slug
       JOIN providers p ON p.id = o.provider_id
       WHERE o.id = ?`,
    )
    .get(orderId) as unknown as (OrderRow & {
    country_name: string;
    country_flag: string;
    service_name: string;
    provider_name: string;
  }) | undefined;
  if (!row) return null;
  const isOwner = row.user_id === viewer.id;
  const isStaff = viewer.role === "admin" || viewer.role === "support";
  if (!isOwner && !isStaff) return null;

  const events = (
    db.prepare("SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at ASC, id ASC").all(orderId) as unknown as {
      id: string;
      from_status: string | null;
      to_status: string;
      message: string;
      actor_type: string;
      created_at: number;
    }[]
  ).map((event) => ({
    id: event.id,
    fromStatus: event.from_status,
    toStatus: event.to_status,
    message: event.message,
    actorType: event.actor_type,
    createdAt: event.created_at,
  }));

  const messageCountRow = db.prepare("SELECT COUNT(*) AS n FROM order_messages WHERE order_id = ? AND expires_at > ?").get(orderId, Date.now()) as { n: number };
  let messages: OrderMessageView[] = [];
  const canSeeMessages = isOwner && ["active", "completed", "refund_pending"].includes(row.status);
  if (canSeeMessages) {
    const rawMessages = db
      .prepare("SELECT * FROM order_messages WHERE order_id = ? AND expires_at > ? ORDER BY received_at DESC LIMIT 50")
      .all(orderId, Date.now()) as unknown as {
      id: string;
      sender: string;
      body_enc: string;
      code_enc: string | null;
      received_at: number;
      expires_at: number;
    }[];
    messages = rawMessages.map((message) => ({
      id: message.id,
      sender: message.sender,
      body: decryptText(message.body_enc),
      code: message.code_enc ? decryptText(message.code_enc) : null,
      receivedAt: message.received_at,
      expiresAt: message.expires_at,
    }));
  }

  const refundRow = db
    .prepare("SELECT id, status, reason, admin_note, created_at, processed_at FROM refunds WHERE order_id = ? ORDER BY created_at DESC LIMIT 1")
    .get(orderId) as
    | { id: string; status: string; reason: string; admin_note: string | null; created_at: number; processed_at: number | null }
    | undefined;
  const testimonialRow = db
    .prepare("SELECT id, rating, body, status FROM testimonials WHERE order_id = ?")
    .get(orderId) as { id: string; rating: number; body: string; status: string } | undefined;

  const hasOpenRefund = Boolean(
    db.prepare("SELECT 1 AS x FROM refunds WHERE order_id = ? AND status IN ('requested','approved','processing','completed')").get(orderId),
  );

  return {
    id: row.id,
    orderCode: row.order_code,
    userId: row.user_id,
    offerId: row.offer_id,
    providerId: row.provider_id,
    providerName: row.provider_name,
    countryCode: row.country_code,
    countryName: row.country_name,
    countryFlag: row.country_flag,
    serviceSlug: row.service_slug,
    serviceName: row.service_name,
    numberType: row.number_type,
    durationMinutes: row.duration_minutes,
    amountMinor: row.amount_minor,
    currency: row.currency,
    status: row.status,
    providerStatus: row.provider_status,
    phoneNumber: isOwner && row.phone_number_enc ? decryptText(row.phone_number_enc) : isStaff && row.phone_number_enc ? maskPhone(safeDecrypt(row.phone_number_enc)) : null,
    failureReason: row.failure_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    activatedAt: row.activated_at,
    expiresAt: row.expires_at,
    cancelledAt: row.cancelled_at,
    refundedAt: row.refunded_at,
    events,
    messages,
    messageCount: messageCountRow.n,
    refund: refundRow
      ? {
          id: refundRow.id,
          status: refundRow.status,
          reason: refundRow.reason,
          adminNote: refundRow.admin_note,
          createdAt: refundRow.created_at,
          processedAt: refundRow.processed_at,
        }
      : null,
    testimonial: testimonialRow
      ? { id: testimonialRow.id, rating: testimonialRow.rating, body: testimonialRow.body, status: testimonialRow.status }
      : null,
    canCancel: isOwner && row.status === "waiting_provider",
    canRefund: isOwner && ["active", "completed", "expired"].includes(row.status) && !hasOpenRefund,
    canReview: isOwner && row.status === "completed" && !testimonialRow,
  };
}

function safeDecrypt(payload: string): string | null {
  try {
    return decryptText(payload);
  } catch {
    return null;
  }
}

function extractCode(body: string): string | null {
  const match = /(\D|^)(\d{4,8})(\D|$)/.exec(body);
  return match ? match[2] : null;
}

function storeProviderMessages(order: OrderRow, messages: ProviderMessage[]) {
  if (messages.length === 0) return 0;
  let inserted = 0;
  withTx((tx) => {
    const expiresAt = order.expires_at || Date.now() + 2 * 60 * 60 * 1000;
    for (const message of messages) {
      const result = tx
        .prepare(
          `INSERT OR IGNORE INTO order_messages
            (id, order_id, provider_message_id, sender, body_enc, code_enc, received_at, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          uuid(),
          order.id,
          message.providerMessageId,
          message.sender,
          encryptText(message.body),
          extractCode(message.body) ? encryptText(extractCode(message.body) as string) : null,
          Math.min(message.receivedAt, Date.now()),
          expiresAt,
          Date.now(),
        );
      inserted += Number(result.changes);
    }
    // Operational retention: expired message content is removed on every refresh.
    tx.prepare("DELETE FROM order_messages WHERE expires_at <= ?").run(Date.now());
  });
  if (inserted > 0) {
    notifyTx(getDb(), order.user_id, "New message received", `Order ${order.order_code} has a new inbound message. Open the order to view it.`, "info", `/dashboard/orders/${order.id}`);
  }
  return inserted;
}

export async function refreshOrder(orderId: string): Promise<OrderRow> {
  let row = orderRow(orderId);
  if (!row) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
  const now = Date.now();
  if (row.status === "active" && row.expires_at && row.expires_at <= now) {
    row = await expireOrder(orderId);
    return row;
  }
  if (row.status !== "active" || row.provider_id !== "twilio") return row;
  const adapter = getProviderAdapter(row.provider_id);
  if (!adapter.isConfigured()) return row;
  try {
    const status = await adapter.getStatus(providerOrderFrom(row));
    if (status.providerStatus !== row.provider_status) {
      withTx((tx) => {
        tx.prepare("UPDATE orders SET provider_status = ?, updated_at = ? WHERE id = ?").run(status.providerStatus, Date.now(), orderId);
      });
    }
    if (status.terminal === "released") {
      row = withTx((tx) =>
        transitionOrderTx(tx, orderId, "expired", {
          actorType: "provider",
          message: "The provider released this number before the rental period ended.",
          fields: { provider_status: status.providerStatus },
        }),
      );
      return row;
    }
    const messages = await adapter.getMessages(providerOrderFrom(row));
    storeProviderMessages(row, messages);
  } catch (error) {
    if (!(error instanceof DomainError)) console.error("Order refresh failed:", error);
  }
  return orderRow(orderId) as OrderRow;
}

export async function expireOrder(orderId: string): Promise<OrderRow> {
  const row = orderRow(orderId);
  if (!row) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
  if (row.status !== "active") return row;
  const adapter = getProviderAdapter(row.provider_id);
  let releaseNote = "";
  if (row.provider_order_id && adapter.isConfigured()) {
    try {
      await adapter.release(providerOrderFrom(row));
    } catch (error) {
      releaseNote = error instanceof DomainError ? ` Release failed: ${error.message}` : " Release failed.";
      console.error("Provider release failed for order", row.id, error);
    }
  }
  return withTx((tx) => {
    const fresh = tx.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow | undefined;
    if (!fresh || fresh.status !== "active") return fresh || row;
    const updated = transitionOrderTx(tx, orderId, "expired", {
      actorType: "system",
      message: `The rental period ended and the number was released.${releaseNote}`,
    });
    notifyTx(tx, fresh.user_id, "Number expired", `Order ${fresh.order_code} reached the end of its rental period.`, "warning", `/dashboard/orders/${orderId}`);
    return updated;
  });
}

let lastSweep = 0;

export function expireDueOrders(force = false): number {
  const now = Date.now();
  if (!force && now - lastSweep < 20_000) return 0;
  lastSweep = now;
  const due = getDb()
    .prepare("SELECT id FROM orders WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= ? ORDER BY expires_at ASC LIMIT 20")
    .all(now) as { id: string }[];
  // Synchronous callers cannot await provider release; run the sweep in the background.
  for (const item of due) void expireOrder(item.id).catch((error) => console.error("Expiry sweep failed:", error));
  return due.length;
}

export async function cancelOrderByUser(orderId: string, userId: string): Promise<OrderRow> {
  const row = orderRow(orderId);
  if (!row || row.user_id !== userId) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
  if (row.status !== "waiting_provider") {
    throw new DomainError("CANCEL_NOT_ALLOWED", "Only an order that is waiting for the provider can be cancelled. Active numbers need a refund request.", 409);
  }
  const adapter = getProviderAdapter(row.provider_id);
  await adapter.cancel(providerOrderFrom(row));
  return withTx((tx) => {
    const fresh = tx.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow | undefined;
    if (!fresh || fresh.user_id !== userId) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
    const updated = transitionOrderTx(tx, orderId, "cancelled", {
      actorType: "customer",
      actorId: userId,
      message: "Cancelled by the customer before a number was assigned.",
      fields: { cancelled_at: Date.now() },
    });
    creditWalletTx(tx, {
      userId,
      amountMinor: fresh.amount_minor,
      type: "refund",
      reference: `order_refund:${orderId}`,
      description: `Refund for cancelled order ${fresh.order_code}`,
      orderId,
    });
    if (fresh.offer_id) tx.prepare("UPDATE offers SET available_count = available_count + 1, updated_at = ? WHERE id = ?").run(Date.now(), fresh.offer_id);
    notifyTx(tx, userId, "Order cancelled", `Order ${fresh.order_code} was cancelled and the full amount returned to your wallet.`, "info", `/dashboard/orders/${orderId}`);
    return updated;
  });
}

export function requestRefund(orderId: string, userId: string, reason: string): OrderRow {
  return withTx((tx) => {
    const row = tx.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow | undefined;
    if (!row || row.user_id !== userId) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
    if (!["active", "completed", "expired"].includes(row.status)) {
      throw new DomainError("REFUND_NOT_ALLOWED", "This order is not eligible for a refund request in its current state.", 409);
    }
    const open = tx.prepare("SELECT 1 AS x FROM refunds WHERE order_id = ? AND status IN ('requested','approved','processing','completed')").get(orderId);
    if (open) throw new DomainError("REFUND_EXISTS", "A refund request already exists for this order.", 409);
    const now = Date.now();
    const refundId = `ref_${uuid()}`;
    tx.prepare(
      `INSERT INTO refunds (id, order_id, user_id, amount_minor, status, reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'requested', ?, ?, ?)`,
    ).run(refundId, orderId, userId, row.amount_minor, reason, now, now);
    const updated = transitionOrderTx(tx, orderId, "refund_pending", {
      actorType: "customer",
      actorId: userId,
      message: "Customer requested a refund. The order is under review.",
      fields: { previous_status: row.status },
    });
    notifyTx(tx, userId, "Refund request received", `We received your refund request for order ${row.order_code}. Support will review it.`, "info", `/dashboard/orders/${orderId}`);
    return updated;
  });
}

export async function decideRefund(
  refundId: string,
  decision: "approve" | "reject",
  adminId: string,
  note?: string,
): Promise<void> {
  const db = getDb();
  const refund = db.prepare("SELECT * FROM refunds WHERE id = ?").get(refundId) as
    | { id: string; order_id: string; user_id: string; amount_minor: number; status: string; reason: string }
    | undefined;
  if (!refund) throw new DomainError("REFUND_NOT_FOUND", "Refund request was not found.", 404);
  if (refund.status !== "requested") throw new DomainError("REFUND_ALREADY_HANDLED", "This refund request was already handled.", 409);
  const order = orderRow(refund.order_id);
  if (!order) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
  if (order.status !== "refund_pending") throw new DomainError("INVALID_TRANSITION", "Order is not waiting for a refund decision.", 409);

  if (decision === "reject") {
    withTx((tx) => {
      const fresh = tx.prepare("SELECT * FROM refunds WHERE id = ?").get(refundId) as { status: string } | undefined;
      if (!fresh || fresh.status !== "requested") throw new DomainError("REFUND_ALREADY_HANDLED", "This refund request was already handled.", 409);
      const restore = order.previous_status && ["active", "completed", "expired"].includes(order.previous_status) ? order.previous_status : "active";
      transitionOrderTx(tx, order.id, restore, {
        actorType: "admin",
        actorId: adminId,
        message: `Refund request rejected.${note ? ` Note: ${note}` : ""}`,
        fields: { previous_status: null },
      });
      tx.prepare("UPDATE refunds SET status = 'rejected', admin_note = ?, updated_at = ?, processed_at = ? WHERE id = ?").run(
        note || null,
        Date.now(),
        Date.now(),
        refundId,
      );
      notifyTx(tx, refund.user_id, "Refund request rejected", `Your refund request for order ${order.order_code} was rejected.${note ? ` Reason: ${note}` : ""}`, "warning", `/dashboard/orders/${order.id}`);
    });
    return;
  }

  // Release the provider number before crediting the wallet.
  const adapter = getProviderAdapter(order.provider_id);
  if (order.provider_order_id && adapter.isConfigured()) {
    try {
      await adapter.release(providerOrderFrom(order));
    } catch (error) {
      if (error instanceof DomainError) {
        throw new DomainError("PROVIDER_RELEASE_FAILED", `The provider number could not be released: ${error.message}`, 502);
      }
      throw error;
    }
  }

  withTx((tx) => {
    const fresh = tx.prepare("SELECT * FROM refunds WHERE id = ?").get(refundId) as { status: string } | undefined;
    if (!fresh || fresh.status !== "requested") throw new DomainError("REFUND_ALREADY_HANDLED", "This refund request was already handled.", 409);
    const now = Date.now();
    transitionOrderTx(tx, order.id, "refunded", {
      actorType: "admin",
      actorId: adminId,
      message: `Refund approved.${note ? ` Note: ${note}` : ""}`,
      fields: { refunded_at: now, previous_status: null },
    });
    creditWalletTx(tx, {
      userId: refund.user_id,
      amountMinor: refund.amount_minor,
      type: "refund",
      reference: `refund:${refundId}`,
      description: `Approved refund for order ${order.order_code}`,
      orderId: order.id,
      refundId,
      createdBy: adminId,
    });
    tx.prepare("UPDATE refunds SET status = 'completed', admin_note = ?, updated_at = ?, processed_at = ? WHERE id = ?").run(
      note || null,
      now,
      now,
      refundId,
    );
    notifyTx(tx, refund.user_id, "Refund approved", `$${(refund.amount_minor / 100).toFixed(2)} was returned to your wallet for order ${order.order_code}.`, "success", "/dashboard/wallet");
  });
}

export function assignNumberToOrder(orderId: string, adminId: string, phoneNumber: string, note?: string): OrderRow {
  const normalized = phoneNumber.replace(/[\s-]/g, "");
  return withTx((tx) => {
    const row = tx.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow | undefined;
    if (!row) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
    if (row.status !== "waiting_provider") throw new DomainError("INVALID_TRANSITION", "Only an order waiting for the provider can receive a number.", 409);
    const now = Date.now();
    const updated = transitionOrderTx(tx, orderId, "active", {
      actorType: "admin",
      actorId: adminId,
      message: `Number assigned by an administrator.${note ? ` ${note}` : ""}`,
      fields: {
        phone_number_enc: encryptText(normalized),
        activated_at: now,
        expires_at: now + row.duration_minutes * 60_000,
        provider_status: "fulfilled_manually",
        provider_order_id: row.provider_order_id || `manual:${row.order_code}`,
      },
    });
    qualifyReferralTx(tx, row.user_id);
    notifyTx(tx, row.user_id, "Number assigned", `Your number for order ${row.order_code} is active. Open the order to view it.`, "success", `/dashboard/orders/${orderId}`);
    return updated;
  });
}

export function adminFailAndRefundOrder(orderId: string, adminId: string, note?: string): OrderRow {
  return withTx((tx) => {
    const row = tx.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow | undefined;
    if (!row) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
    if (row.status !== "waiting_provider") throw new DomainError("INVALID_TRANSITION", "Only an order waiting for the provider can be failed and refunded here.", 409);
    const reason = note?.trim() || "Provider could not supply the number.";
    const updated = transitionOrderTx(tx, orderId, "failed", {
      actorType: "admin",
      actorId: adminId,
      message: `Order failed by administrator: ${reason}`,
      fields: { failure_reason: reason, provider_status: "admin_failed" },
    });
    creditWalletTx(tx, {
      userId: row.user_id,
      amountMinor: row.amount_minor,
      type: "refund",
      reference: `order_refund:${orderId}`,
      description: `Refund for failed order ${row.order_code}`,
      orderId,
      createdBy: adminId,
    });
    if (row.offer_id) tx.prepare("UPDATE offers SET available_count = available_count + 1, updated_at = ? WHERE id = ?").run(Date.now(), row.offer_id);
    notifyTx(tx, row.user_id, "Order failed and refunded", `Order ${row.order_code} could not be fulfilled. The full amount was returned to your wallet.`, "danger", `/dashboard/orders/${orderId}`);
    return updated;
  });
}

export async function adminCompleteOrder(orderId: string, adminId: string, note?: string): Promise<OrderRow> {
  const existing = orderRow(orderId);
  if (!existing) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
  if (existing.status === "active" && existing.provider_order_id) {
    const adapter = getProviderAdapter(existing.provider_id);
    if (adapter.isConfigured()) {
      try {
        await adapter.release(providerOrderFrom(existing));
      } catch (error) {
        if (error instanceof DomainError) throw error;
        throw new DomainError("PROVIDER_RELEASE_FAILED", "The provider number could not be released.", 502);
      }
    }
  }
  return withTx((tx) => {
    const row = tx.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow | undefined;
    if (!row) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
    const updated = transitionOrderTx(tx, orderId, "completed", {
      actorType: "admin",
      actorId: adminId,
      message: `Order marked as completed.${note ? ` ${note}` : ""}`,
    });
    qualifyReferralTx(tx, row.user_id);
    notifyTx(tx, row.user_id, "Order completed", `Order ${row.order_code} is completed. You can leave a verified review.`, "success", `/dashboard/orders/${orderId}`);
    return updated;
  });
}

export function addManualMessage(orderId: string, adminId: string, input: { sender: string; body: string }): void {
  const row = orderRow(orderId);
  if (!row) throw new DomainError("ORDER_NOT_FOUND", "Order was not found.", 404);
  if (row.status !== "active") throw new DomainError("INVALID_TRANSITION", "Messages can be added only to an active order.", 409);
  if (row.expires_at && row.expires_at <= Date.now()) throw new DomainError("ORDER_EXPIRED", "This order has expired.", 409);
  if (row.provider_id !== "manual") throw new DomainError("INVALID_PROVIDER", "Manual messages are only for orders fulfilled by administrators.", 409);
  const code = extractCode(input.body);
  const now = Date.now();
  withTx((tx) => {
    tx.prepare(
      `INSERT INTO order_messages (id, order_id, provider_message_id, sender, body_enc, code_enc, received_at, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      uuid(),
      orderId,
      `manual:${uuid()}`,
      input.sender,
      encryptText(input.body),
      code ? encryptText(code) : null,
      now,
      row.expires_at || now + 2 * 60 * 60 * 1000,
      now,
    );
    insertEventTx(tx, orderId, row.status, row.status, "A new message was added to this order by an administrator.", "admin", adminId);
    notifyTx(tx, row.user_id, "New message received", `Order ${row.order_code} has a new inbound message. Open the order to view it.`, "info", `/dashboard/orders/${orderId}`);
  });
}

export function listOrdersForUser(userId: string, status: string | null, limit = 50): Record<string, unknown>[] {
  expireDueOrders();
  const db = getDb();
  const params: Array<string | number> = [userId];
  let where = "WHERE o.user_id = ?";
  if (status && status !== "all") {
    where += " AND o.status = ?";
    params.push(status);
  }
  return db
    .prepare(
      `SELECT o.id, o.order_code, o.country_code, o.service_slug, o.number_type, o.duration_minutes, o.amount_minor, o.currency,
              o.status, o.created_at, o.updated_at, o.activated_at, o.expires_at, o.failure_reason,
              c.name AS country_name, c.flag AS country_flag, s.name AS service_name
       FROM orders o
       JOIN countries c ON c.code = o.country_code
       JOIN services s ON s.slug = o.service_slug
       ${where}
       ORDER BY o.created_at DESC LIMIT ?`,
    )
    .all(...params, limit) as Record<string, unknown>[];
}
