import type { DatabaseSync } from "node:sqlite";
import type { AttachmentInput } from "./attachments";
import { insertAttachmentTx } from "./attachments";
import { getDb, withTx } from "./db";
import { DomainError } from "./errors";
import { uuid } from "./security";

export type TicketMessageView = {
  id: string;
  senderRole: "customer" | "support" | "admin" | "system";
  senderName: string;
  body: string;
  createdAt: number;
  attachments: { id: string; filename: string; mimeType: string; sizeBytes: number }[];
};

export type TicketDetail = {
  id: string;
  ticketCode: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  category: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: string;
  createdAt: number;
  updatedAt: number;
  messages: TicketMessageView[];
};

function generateTicketCode(db: DatabaseSync): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 10; i += 1) {
    const bytes = uuid().replace(/-/g, "");
    let code = "SUP-";
    for (let j = 0; j < 6; j += 1) code += alphabet[parseInt(bytes[j], 16) % alphabet.length];
    if (!db.prepare("SELECT 1 AS x FROM support_tickets WHERE ticket_code = ?").get(code)) return code;
  }
  throw new DomainError("TICKET_CODE_FAILED", "Could not create a ticket reference.", 500);
}

export function createTicket(input: {
  userId: string;
  subject: string;
  category: string;
  priority: "low" | "normal" | "high" | "urgent";
  body: string;
  attachment?: AttachmentInput;
}): { id: string; ticketCode: string } {
  const db = getDb();
  const now = Date.now();
  const id = `tkt_${uuid()}`;
  const ticketCode = generateTicketCode(db);
  withTx((tx) => {
    tx.prepare(
      `INSERT INTO support_tickets (id, ticket_code, user_id, subject, category, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
    ).run(id, ticketCode, input.userId, input.subject, input.category, input.priority, now, now);
    const messageId = `msg_${uuid()}`;
    tx.prepare("INSERT INTO ticket_messages (id, ticket_id, sender_id, sender_role, body, created_at) VALUES (?, ?, ?, 'customer', ?, ?)").run(
      messageId,
      id,
      input.userId,
      input.body,
      now,
    );
    if (input.attachment) insertAttachmentTx(tx, id, messageId, input.attachment);
    tx.prepare("INSERT INTO notifications (id, user_id, title, body, type, link, created_at) VALUES (?, ?, ?, ?, 'info', ?, ?)").run(
      uuid(),
      input.userId,
      "Support ticket received",
      `Ticket ${ticketCode} was created. Our team will reply in this conversation.`,
      `/dashboard/support/${id}`,
      now,
    );
  });
  return { id, ticketCode };
}

export function addTicketMessage(input: {
  ticketId: string;
  senderId: string;
  senderRole: "customer" | "support" | "admin";
  body: string;
  attachment?: AttachmentInput;
  forceStatus?: "open" | "in_progress" | "waiting_customer" | "resolved" | "closed";
}): void {
  withTx((tx) => {
    const ticket = tx
      .prepare("SELECT id, user_id, status, ticket_code FROM support_tickets WHERE id = ?")
      .get(input.ticketId) as { id: string; user_id: string; status: string; ticket_code: string } | undefined;
    if (!ticket) throw new DomainError("TICKET_NOT_FOUND", "Support ticket was not found.", 404);
    if (input.senderRole === "customer" && ticket.user_id !== input.senderId) {
      throw new DomainError("TICKET_NOT_FOUND", "Support ticket was not found.", 404);
    }
    if (ticket.status === "closed" && input.senderRole === "customer") {
      throw new DomainError("TICKET_CLOSED", "This ticket is closed. Open a new ticket for a new issue.", 409);
    }
    const now = Date.now();
    const messageId = `msg_${uuid()}`;
    tx.prepare("INSERT INTO ticket_messages (id, ticket_id, sender_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
      messageId,
      input.ticketId,
      input.senderId,
      input.senderRole,
      input.body,
      now,
    );
    if (input.attachment) insertAttachmentTx(tx, input.ticketId, messageId, input.attachment);

    let status = input.forceStatus || ticket.status;
    if (!input.forceStatus) {
      if (input.senderRole === "customer" && ["waiting_customer", "resolved"].includes(ticket.status)) status = "open";
      if (input.senderRole !== "customer" && ticket.status === "open") status = "in_progress";
    }
    tx.prepare("UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?").run(status, now, input.ticketId);
    if (input.senderRole !== "customer") {
      tx.prepare("INSERT INTO notifications (id, user_id, title, body, type, link, created_at) VALUES (?, ?, ?, ?, 'info', ?, ?)").run(
        uuid(),
        ticket.user_id,
        "Support replied",
        `There is a new reply on ticket ${ticket.ticket_code}.`,
        `/dashboard/support/${ticket.id}`,
        now,
      );
    }
  });
}

export function getTicketDetail(ticketId: string): TicketDetail | null {
  const db = getDb();
  const ticket = db
    .prepare(
      `SELECT t.*, u.name AS customer_name, u.email AS customer_email
       FROM support_tickets t JOIN users u ON u.id = t.user_id WHERE t.id = ?`,
    )
    .get(ticketId) as
    | {
        id: string;
        ticket_code: string;
        user_id: string;
        customer_name: string;
        customer_email: string;
        subject: string;
        category: string;
        priority: "low" | "normal" | "high" | "urgent";
        status: string;
        created_at: number;
        updated_at: number;
      }
    | undefined;
  if (!ticket) return null;

  const messages = db
    .prepare(
      `SELECT m.id, m.sender_role, m.body, m.created_at, COALESCE(u.name, 'Vantel') AS sender_name
       FROM ticket_messages m LEFT JOIN users u ON u.id = m.sender_id
       WHERE m.ticket_id = ? ORDER BY m.created_at ASC, m.id ASC`,
    )
    .all(ticketId) as { id: string; sender_role: TicketMessageView["senderRole"]; body: string; created_at: number; sender_name: string }[];
  const attachments = db
    .prepare("SELECT id, message_id, filename, mime_type, size_bytes FROM ticket_attachments WHERE ticket_id = ? ORDER BY created_at ASC")
    .all(ticketId) as { id: string; message_id: string; filename: string; mime_type: string; size_bytes: number }[];

  return {
    id: ticket.id,
    ticketCode: ticket.ticket_code,
    userId: ticket.user_id,
    customerName: ticket.customer_name,
    customerEmail: ticket.customer_email,
    subject: ticket.subject,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    createdAt: ticket.created_at,
    updatedAt: ticket.updated_at,
    messages: messages.map((message) => ({
      id: message.id,
      senderRole: message.sender_role,
      senderName: message.sender_name,
      body: message.body,
      createdAt: message.created_at,
      attachments: attachments
        .filter((attachment) => attachment.message_id === message.id)
        .map((attachment) => ({
          id: attachment.id,
          filename: attachment.filename,
          mimeType: attachment.mime_type,
          sizeBytes: attachment.size_bytes,
        })),
    })),
  };
}

export function listUserTickets(userId: string): Record<string, unknown>[] {
  return getDb()
    .prepare(
      `SELECT t.id, t.ticket_code, t.subject, t.category, t.priority, t.status, t.created_at, t.updated_at,
              (SELECT COUNT(*) FROM ticket_messages m WHERE m.ticket_id = t.id) AS message_count
       FROM support_tickets t WHERE t.user_id = ? ORDER BY t.updated_at DESC LIMIT 100`,
    )
    .all(userId) as Record<string, unknown>[];
}
