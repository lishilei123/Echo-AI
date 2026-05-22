import { Hono } from 'hono';
import { z } from 'zod';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/client.js';
import { attachments, chats, messages } from '../db/schema.js';
import { requireUser } from '../middleware/auth.js';
import { writeAudit } from '../lib/audit.js';
import { deleteUserMessageFiles } from '../lib/files.js';

type AttachmentMeta = {
  id: number;
  filename: string;
  mime: string;
  size: number;
  kind: 'image' | 'document';
};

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

  if (chat.userId !== user.id && user.role === 'admin') {
    await writeAudit('admin.view_chat', user.id, chat.id, { targetUserId: chat.userId });
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.chatId, id))
    .orderBy(asc(messages.id));

  const byMessage = new Map<number, AttachmentMeta[]>();
  if (msgs.length > 0) {
    const atts = await db
      .select({
        id: attachments.id,
        messageId: attachments.messageId,
        filename: attachments.filename,
        mime: attachments.mime,
        size: attachments.size,
      })
      .from(attachments)
      .where(inArray(attachments.messageId, msgs.map((m) => m.id)));
    for (const a of atts) {
      const meta: AttachmentMeta = {
        id: a.id,
        filename: a.filename,
        mime: a.mime,
        size: a.size,
        kind: a.mime.startsWith('image/') ? 'image' : 'document',
      };
      byMessage.set(a.messageId, [...(byMessage.get(a.messageId) ?? []), meta]);
    }
  }

  return c.json({
    id: chat.id,
    title: chat.title,
    systemPrompt: chat.systemPrompt,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    messages: msgs.map((m) => ({ ...m, attachments: byMessage.get(m.id) ?? [] })),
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

  const owned = await db
    .select({ id: chats.id })
    .from(chats)
    .where(and(eq(chats.id, id), eq(chats.userId, user.id)))
    .get();
  if (!owned) return c.json({ deleted: 0 });

  // 先清磁盘文件,再级联删库(消息/附件行随会话删除)。
  const msgIds = await db.select({ id: messages.id }).from(messages).where(eq(messages.chatId, id));
  for (const m of msgIds) await deleteUserMessageFiles(user.id, m.id);

  const result = await db
    .delete(chats)
    .where(and(eq(chats.id, id), eq(chats.userId, user.id)));

  return c.json({ deleted: result.changes ?? 0 });
});

export default chatsRoute;
