import { Hono } from 'hono';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { attachments, chats, messages } from '../db/schema.js';
import { requireUser } from '../middleware/auth.js';
import { uploadRateLimit } from '../middleware/rateLimit.js';
import { FileError, isInsideUploadDir, storeTemp, validateFile } from '../lib/files.js';

const attachmentsRoute = new Hono();

attachmentsRoute.use('*', requireUser);

attachmentsRoute.post('/:id/attachments', async (c) => {
  const user = c.get('user');
  const chatId = Number(c.req.param('id'));
  if (!Number.isFinite(chatId)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const chat = await db
    .select({ id: chats.id })
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
    .get();
  if (!chat) return c.json({ error: { code: 'not_found', message: '会话不存在' } }, 404);

  if (!uploadRateLimit(user.id)) {
    return c.json({ error: { code: 'rate_limited', message: '上传过于频繁,请稍后再试' } }, 429);
  }

  const body = await c.req.parseBody().catch(() => null);
  const file = body?.['file'];
  if (!(file instanceof File)) {
    return c.json({ error: { code: 'invalid', message: '缺少文件' } }, 422);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let validated;
  try {
    validated = validateFile(buffer, file.name);
  } catch (err) {
    const message = err instanceof FileError ? err.message : '文件校验失败';
    return c.json({ error: { code: 'invalid_file', message } }, 422);
  }

  const token = await storeTemp(user.id, validated, buffer);
  return c.json({
    token,
    filename: validated.filename,
    mime: validated.mime,
    size: validated.size,
    kind: validated.kind,
  });
});

attachmentsRoute.get('/:cid/attachments/:aid', async (c) => {
  const user = c.get('user');
  const cid = Number(c.req.param('cid'));
  const aid = Number(c.req.param('aid'));
  if (!Number.isFinite(cid) || !Number.isFinite(aid)) {
    return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);
  }

  const row = await db
    .select({
      filename: attachments.filename,
      mime: attachments.mime,
      storagePath: attachments.storagePath,
      chatId: chats.id,
      ownerId: chats.userId,
    })
    .from(attachments)
    .innerJoin(messages, eq(messages.id, attachments.messageId))
    .innerJoin(chats, eq(chats.id, messages.chatId))
    .where(eq(attachments.id, aid))
    .get();

  if (!row || row.chatId !== cid) return c.json({ error: { code: 'not_found', message: '附件不存在' } }, 404);
  if (row.ownerId !== user.id && user.role !== 'admin') {
    return c.json({ error: { code: 'forbidden', message: '无权访问' } }, 403);
  }
  if (!isInsideUploadDir(row.storagePath) || !existsSync(row.storagePath)) {
    return c.json({ error: { code: 'gone', message: '文件已不存在' } }, 410);
  }

  const data = await readFile(row.storagePath);
  const asciiName = row.filename.replace(/[^\x20-\x7e]/g, '_');
  c.header('Content-Type', row.mime);
  c.header(
    'Content-Disposition',
    `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
  );
  return c.body(data as unknown as ArrayBuffer);
});

export default attachmentsRoute;
