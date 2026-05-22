import { Hono } from 'hono';
import { desc, eq, gte } from 'drizzle-orm';
import { db } from '../db/client.js';
import { auditLogs, users } from '../db/schema.js';
import { requireAdmin } from '../middleware/auth.js';

const adminAudit = new Hono();

adminAudit.use('*', requireAdmin);

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

adminAudit.get('/', async (c) => {
  const limitRaw = Number(c.req.query('limit'));
  const offsetRaw = Number(c.req.query('offset'));
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 200) : 100;
  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0;
  const since = Date.now() - NINETY_DAYS_MS;

  const rows = await db
    .select({
      id: auditLogs.id,
      event: auditLogs.event,
      actorId: auditLogs.actorId,
      actorEmail: users.email,
      targetId: auditLogs.targetId,
      meta: auditLogs.meta,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .where(gte(auditLogs.createdAt, since))
    .orderBy(desc(auditLogs.id))
    .limit(limit)
    .offset(offset);

  return c.json({ logs: rows });
});

export default adminAudit;
