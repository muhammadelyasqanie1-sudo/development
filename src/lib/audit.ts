import type { DatabaseSync } from "node:sqlite";
import { getDb } from "./db";
import { uuid } from "./security";

export type AuditInput = { actorId?: string | null; actorRole?: string | null; action: string; entityType: string; entityId?: string | null; metadata?: Record<string, unknown>; ip?: string | null };

export function writeAudit(db: DatabaseSync, input: AuditInput) { db.prepare(`INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, metadata_json, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(uuid(), input.actorId || null, input.actorRole || null, input.action, input.entityType, input.entityId || null, JSON.stringify(input.metadata || {}), input.ip || null, Date.now()); }

export function logAudit(input: AuditInput) { writeAudit(getDb(), input); }
