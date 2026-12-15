import type { DatabaseSync } from "node:sqlite";
import { DomainError } from "./errors";
import { uuid } from "./security";

export type AttachmentInput = { filename: string; mimeType: "image/png" | "image/jpeg" | "image/webp" | "application/pdf" | "text/plain"; sizeBytes: number; dataBase64: string };

const MAX_BYTES = 2 * 1024 * 1024;

function matchesMagic(mime: string, data: Buffer): boolean {
  if (mime === "image/png") return data.length > 8 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47;
  if (mime === "image/jpeg") return data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  if (mime === "image/webp") return data.length > 12 && data.subarray(0, 4).toString("ascii") === "RIFF" && data.subarray(8, 12).toString("ascii") === "WEBP";
  if (mime === "application/pdf") return data.length > 5 && data.subarray(0, 5).toString("ascii") === "%PDF-";
  if (mime === "text/plain") return !data.includes(0);
  return false;
}

export function validateAttachment(input: AttachmentInput): Buffer {
  if (!/^[A-Za-z0-9._ ()\-]+$/.test(input.filename)) throw new DomainError("INVALID_ATTACHMENT", "The attachment filename contains unsupported characters.", 422);
  let data: Buffer;
  try { data = Buffer.from(input.dataBase64, "base64"); } catch { throw new DomainError("INVALID_ATTACHMENT", "The attachment could not be decoded.", 422); }
  if (data.length === 0 || data.length > MAX_BYTES) throw new DomainError("ATTACHMENT_TOO_LARGE", "Attachments must be smaller than 2 MB.", 413);
  if (data.length !== input.sizeBytes) throw new DomainError("INVALID_ATTACHMENT", "The attachment size does not match the uploaded file.", 422);
  if (!matchesMagic(input.mimeType, data)) throw new DomainError("INVALID_ATTACHMENT", "The file content does not match its declared type.", 422);
  return data;
}

export function insertAttachmentTx(db: DatabaseSync, ticketId: string, messageId: string, input: AttachmentInput): string {
  const data = validateAttachment(input);
  const id = `att_${uuid()}`;
  db.prepare("INSERT INTO ticket_attachments (id, ticket_id, message_id, filename, mime_type, size_bytes, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(id, ticketId, messageId, input.filename.slice(0, 160), input.mimeType, data.length, data, Date.now());
  return id;
}
