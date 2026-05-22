import { Hono } from 'hono';
import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { invites } from '../db/schema.js';
import { requireAdmin } from '../middleware/auth.js';
import { writeAudit } from '../lib/audit.js';

const invitesRoute = new Hono();

invitesRoute.get('/check/:token', async (c) => {
  const token = c.req.param('token');
  const row = await db.select().from(invites).where(eq(invites.token, token)).get();
  if (!row) return c.json({ valid: false });

  const now = Date.now();
  const valid =
    !row.revokedAt && row.expiresAt > now && row.usedCount < row.maxUses;
  return c.json({ valid, expiresAt: row.expiresAt });
});

const adminInvites = new Hono();

adminInvites.use('*', requireAdmin);

adminInvites.get('/', async (c) => {
  const rows = await db.select().from(invites).orderBy(desc(invites.createdAt));
  return c.json({ invites: rows });
});

adminInvites.post('/', async (c) => {
  const parsed = z
    .object({
      maxUses: z.number().int().positive().max(100).optional(),
      ttlDays: z.number().int().positive().max(30).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: '参数错误' } }, 422);
  }

  const user = c.get('user');
  const now = Date.now();
  const ttlDays = parsed.data.ttlDays ?? 7;
  const token = randomBytes(16).toString('base64url');

  const row = await db
    .insert(invites)
    .values({
      token,
      createdBy: user.id,
      maxUses: parsed.data.maxUses ?? 1,
      usedCount: 0,
      expiresAt: now + ttlDays * 24 * 60 * 60 * 1000,
      revokedAt: null,
      createdAt: now,
    })
    .returning()
    .get();

  await writeAudit('invite.create', user.id, row.id, { ttlDays, maxUses: row.maxUses });

  return c.json(row);
});

adminInvites.post('/:id/revoke', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  await db.update(invites).set({ revokedAt: Date.now() }).where(eq(invites.id, id));

  const user = c.get('user');
  await writeAudit('invite.revoke', user.id, id);
  return c.body(null, 204);
});

export { invitesRoute, adminInvites };
