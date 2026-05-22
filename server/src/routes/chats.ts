import { Hono } from 'hono';
import { z } from 'zod';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { chats, messages } from '../db/schema.js';
import { requireUser } from '../middleware/auth.js';

const chatsRoute = new Hono();

chatsRoute.use('*', requireUser);

chatsRoute.get('/', async (c) => {
  const user = c.get('user');
  const targetUserIdRaw = c.req.query('userId');
  let viewerUserId = user.id;
  if (targetUserIdRaw && user.role === 'admin') {
    const n = Number(targetUserIdRaw);
    if (Number.isFinite(n)) viewerUserId = n;
  }
  const rows = await db
    .select({
      id: chats.id,
      title: chats.title,
      createdAt: chats.createdAt,
      updatedAt: chats.updatedAt,
    })
    .from(chats)
    .where(eq(chats.userId, viewerUserId))
    .orderBy(desc(chats.updatedAt));

  return c.json({ chats: rows });
});

chatsRoute.post('/', async (c) => {
  const user = c.get('user');
  const now = Date.now();
  const row = await db
    .insert(chats)
    .values({
      userId: user.id,
      title: '新对话',
      systemPrompt: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: chats.id })
    .get();

  return c.json({ id: row.id, title: '新对话', createdAt: now, updatedAt: now });
});

chatsRoute.get('/:id', async (c) => {
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const chat = await db.select().from(chats).where(eq(chats.id, id)).get();
  if (!chat) return c.json({ error: { code: 'not_found', message: '会话不存在' } }, 404);
  if (chat.userId !== user.id && user.role !== 'admin') {
    return c.json({ error: { code: 'forbidden', message: '无权访问' } }, 403);
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.chatId, id))
    .orderBy(asc(messages.id));

  return c.json({
    id: chat.id,
    title: chat.title,
    systemPrompt: chat.systemPrompt,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    messages: msgs,
  });
});

chatsRoute.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const parsed = z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      systemPrompt: z.string().max(8000).nullable().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: '参数错误' } }, 422);
  }

  const chat = await db.select().from(chats).where(eq(chats.id, id)).get();
  if (!chat) return c.json({ error: { code: 'not_found', message: '会话不存在' } }, 404);
  if (chat.userId !== user.id) {
    return c.json({ error: { code: 'forbidden', message: '无权修改' } }, 403);
  }

  await db
    .update(chats)
    .set({ ...parsed.data, updatedAt: Date.now() })
    .where(eq(chats.id, id));

  return c.body(null, 204);
});

chatsRoute.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const result = await db
    .delete(chats)
    .where(and(eq(chats.id, id), eq(chats.userId, user.id)));

  return c.json({ deleted: result.changes ?? 0 });
});

export default chatsRoute;
