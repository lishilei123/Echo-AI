import { Hono } from 'hono';
import { z } from 'zod';
import { count, desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { messages, chats, users } from '../db/schema.js';
import { requireAdmin } from '../middleware/auth.js';
import { writeAudit } from '../lib/audit.js';
import { deleteUserFiles } from '../lib/files.js';

const adminUsers = new Hono();

adminUsers.use('*', requireAdmin);

adminUsers.get('/', async (c) => {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
      lastActiveAt: users.lastActiveAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  const counts = await db
    .select({ userId: chats.userId, n: count(messages.id) })
    .from(messages)
    .innerJoin(chats, eq(chats.id, messages.chatId))
    .where(eq(messages.role, 'user'))
    .groupBy(chats.userId);

  const countByUser = new Map(counts.map((r) => [r.userId, r.n]));

  return c.json({
    users: rows.map((u) => ({ ...u, messageCount: countByUser.get(u.id) ?? 0 })),
  });
});

adminUsers.patch('/:id', async (c) => {
  const actor = c.get('user');
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const parsed = z
    .object({
      role: z.enum(['user', 'admin']).optional(),
      status: z.enum(['active', 'disabled']).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: '参数错误' } }, 422);
  }

  const target = await db.select().from(users).where(eq(users.id, id)).get();
  if (!target) return c.json({ error: { code: 'not_found', message: '用户不存在' } }, 404);

  if (target.id === actor.id && parsed.data.role === 'user') {
    const adminCount = await db
      .select({ n: count() })
      .from(users)
      .where(eq(users.role, 'admin'))
      .get();
    if ((adminCount?.n ?? 0) <= 1) {
      return c.json({ error: { code: 'last_admin', message: '不能降级最后一个管理员' } }, 422);
    }
  }

  await db.update(users).set(parsed.data).where(eq(users.id, id));
  await writeAudit('user.update', actor.id, id, parsed.data);
  return c.body(null, 204);
});

adminUsers.delete('/:id', async (c) => {
  const actor = c.get('user');
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  if (id === actor.id) {
    return c.json({ error: { code: 'self_delete', message: '不能删除自己' } }, 422);
  }

  await db.delete(users).where(eq(users.id, id));
  await deleteUserFiles(id);
  await writeAudit('user.delete', actor.id, id);
  return c.body(null, 204);
});

export default adminUsers;
