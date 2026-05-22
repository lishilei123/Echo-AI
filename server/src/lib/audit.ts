import { db } from '../db/client.js';
import { auditLogs } from '../db/schema.js';

export type AuditEvent =
  | 'login.success'
  | 'login.failed'
  | 'login.locked'
  | 'logout'
  | 'register'
  | 'invite.create'
  | 'invite.revoke'
  | 'invite.consume'
  | 'model.create'
  | 'model.update'
  | 'model.delete'
  | 'admin.view_chat'
  | 'chat.delete'
  | 'user.update'
  | 'user.delete';

export async function writeAudit(
  event: AuditEvent,
  actorId: number | null,
  targetId: number | null,
  meta?: Record<string, unknown>,
): Promise<void> {
  await db.insert(auditLogs).values({
    event,
    actorId,
    targetId,
    meta: meta ? JSON.stringify(meta) : null,
    createdAt: Date.now(),
  });
}
