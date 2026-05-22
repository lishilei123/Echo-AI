import { Hono } from 'hono';
import type { Context } from 'hono';
import { readFile } from 'node:fs/promises';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import { and, asc, eq, gt, gte } from 'drizzle-orm';
import { db } from '../db/client.js';
import { attachments, chats, messages, models } from '../db/schema.js';
import { requireUser } from '../middleware/auth.js';
import { decryptSecret } from '../lib/crypto.js';
import { getProvider, ProviderError, type ImagePart } from '../providers/index.js';
import { commitTemp, deleteUserMessageFiles, MAX_ATTACHMENTS, readTemp, type ResolvedTemp } from '../lib/files.js';
import { extractDocumentText } from '../lib/extract.js';

const messagesRoute = new Hono();

messagesRoute.use('*', requireUser);

type ModelRow = typeof models.$inferSelect;

interface Turn {
  role: 'user' | 'assistant' | 'system';
  content: string;
  images?: ImagePart[];
}

async function buildStoredTurns(
  rows: Array<{ id: number; role: 'user' | 'assistant' | 'system'; content: string }>,
): Promise<Turn[]> {
  const turns: Turn[] = [];
  for (const row of rows) {
    if (row.role !== 'user') {
      turns.push({ role: row.role, content: row.content });
      continue;
    }

    const atts = await db.select().from(attachments).where(eq(attachments.messageId, row.id));
    const docBlocks: string[] = [];
    const images: ImagePart[] = [];
    for (const att of atts) {
      const buffer = await readFile(att.storagePath).catch(() => null);
      if (!buffer) continue;
      if (att.mime.startsWith('image/')) {
        images.push({ mime: att.mime, dataBase64: buffer.toString('base64') });
      } else {
        let text = '';
        try {
          text = await extractDocumentText(buffer, att.filename, att.mime);
        } catch {
          text = '[附件解析失败]';
        }
        docBlocks.push(`[附件: ${att.filename}]\n${text}\n[/附件]`);
      }
    }
    const content = docBlocks.length ? `${docBlocks.join('\n\n')}\n\n${row.content}`.trim() : row.content || '(见附件)';
    turns.push({ role: 'user', content, images: images.length ? images : undefined });
  }
  return turns;
}

async function streamAssistantReply(
  c: Context,
  chatId: number,
  model: ModelRow,
  turns: Turn[],
  donePayload: Record<string, unknown>,
) {
  const apiKey = decryptSecret({
    cipher: model.apiKeyCipher,
    iv: model.apiKeyIv,
    tag: model.apiKeyTag,
  });

  return streamSSE(c, async (stream) => {
    const ac = new AbortController();
    stream.onAbort(() => ac.abort());

    let assembled = '';
    let assistantMsgId: number | null = null;

    try {
      const provider = getProvider(model.provider);
      for await (const chunk of provider.chat(
        {
          baseURL: model.baseURL,
          apiKey,
          modelId: model.modelId,
          temperature: model.temperature / 100,
          maxContext: model.maxContext,
        },
        { messages: turns, signal: ac.signal },
      )) {
        if (chunk.delta) {
          assembled += chunk.delta;
          await stream.writeSSE({ event: 'delta', data: chunk.delta });
        }
      }
    } catch (err) {
      const msg =
        err instanceof ProviderError
          ? `上游错误: ${err.message}`
          : err instanceof Error
            ? err.message
            : '未知错误';
      await stream.writeSSE({ event: 'error', data: msg });
    }

    if (assembled.length > 0) {
      const row = await db
        .insert(messages)
        .values({
          chatId,
          role: 'assistant',
          content: assembled,
          modelId: model.id,
          createdAt: Date.now(),
        })
        .returning({ id: messages.id })
        .get();
      assistantMsgId = row.id;
    }

    await stream.writeSSE({
      event: 'done',
      data: JSON.stringify({ ...donePayload, assistantMessageId: assistantMsgId }),
    });
  });
}

messagesRoute.post('/:id/messages', async (c) => {
  const user = c.get('user');
  const chatId = Number(c.req.param('id'));
  if (!Number.isFinite(chatId)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const parsed = z
    .object({
      modelId: z.number().int().positive(),
      content: z.string().trim().max(50000),
      attachments: z.array(z.string()).max(MAX_ATTACHMENTS).optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }

  const tokens = parsed.data.attachments ?? [];
  if (parsed.data.content.length === 0 && tokens.length === 0) {
    return c.json({ error: { code: 'invalid', message: '请输入内容或添加附件' } }, 422);
  }

  const chat = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
    .get();
  if (!chat) return c.json({ error: { code: 'not_found', message: '会话不存在' } }, 404);

  const model = await db.select().from(models).where(eq(models.id, parsed.data.modelId)).get();
  if (!model || !model.enabled) {
    return c.json({ error: { code: 'model_unavailable', message: '该模型不可用' } }, 422);
  }

  // 解析上传的临时附件,提前校验(无效 token / vision 门控)再落库。
  const resolved: ResolvedTemp[] = [];
  for (const token of tokens) {
    const t = await readTemp(user.id, token);
    if (!t) return c.json({ error: { code: 'attachment_missing', message: '附件已失效,请重新上传' } }, 422);
    resolved.push(t);
  }
  const hasImage = resolved.some((r) => r.kind === 'image');
  if (hasImage && !model.vision) {
    return c.json(
      { error: { code: 'vision_unsupported', message: '当前模型不支持图片,请切换到支持视觉的模型' } },
      422,
    );
  }

  const history = await db
    .select({ role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.chatId, chatId))
    .orderBy(asc(messages.id));

  const now = Date.now();
  const userMsgRow = await db
    .insert(messages)
    .values({
      chatId,
      role: 'user',
      content: parsed.data.content,
      modelId: model.id,
      createdAt: now,
    })
    .returning({ id: messages.id })
    .get();

  // 落位附件文件 + 入库元数据;文档抽取文本,图片转 base64 注入本轮(单轮附件)。
  const docBlocks: string[] = [];
  const images: ImagePart[] = [];

  await db.update(chats).set({ updatedAt: now }).where(eq(chats.id, chatId));
  if (chat.title === '新对话') {
    const seed = parsed.data.content || resolved[0]?.filename || '新对话';
    const title = seed.replace(/\s+/g, ' ').slice(0, 20) || '新对话';
    await db.update(chats).set({ title }).where(eq(chats.id, chatId));
  }

  for (let i = 0; i < resolved.length; i++) {
    const att = resolved[i];
    const token = tokens[i];
    if (!att || !token) continue;
    const storagePath = await commitTemp(user.id, token, userMsgRow.id, {
      filename: att.filename,
      mime: att.mime,
      kind: att.kind,
      size: att.size,
    });
    await db.insert(attachments).values({
      messageId: userMsgRow.id,
      filename: att.filename,
      mime: att.mime,
      size: att.size,
      sha256: att.sha256,
      storagePath,
      createdAt: Date.now(),
    });

    if (att.kind === 'image') {
      images.push({ mime: att.mime, dataBase64: att.buffer.toString('base64') });
    } else {
      let text = '';
      try {
        text = await extractDocumentText(att.buffer, att.filename, att.mime);
      } catch {
        text = '[附件解析失败]';
      }
      docBlocks.push(`[附件: ${att.filename}]\n${text}\n[/附件]`);
    }
  }

  const userTurnContent = docBlocks.length
    ? `${docBlocks.join('\n\n')}\n\n${parsed.data.content}`.trim()
    : parsed.data.content || '(见附件)';

  const turns: Turn[] = [
    ...(chat.systemPrompt ? [{ role: 'system' as const, content: chat.systemPrompt }] : []),
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user' as const, content: userTurnContent, images: images.length ? images : undefined },
  ];

  return streamAssistantReply(c, chatId, model, turns, { userMessageId: userMsgRow.id });
});

messagesRoute.patch('/:id/messages/:messageId', async (c) => {
  const user = c.get('user');
  const chatId = Number(c.req.param('id'));
  const messageId = Number(c.req.param('messageId'));
  if (!Number.isFinite(chatId) || !Number.isFinite(messageId)) {
    return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);
  }

  const parsed = z
    .object({
      modelId: z.number().int().positive(),
      content: z.string().trim().min(1).max(50000),
    })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }

  const chat = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
    .get();
  if (!chat) return c.json({ error: { code: 'not_found', message: '会话不存在' } }, 404);

  const target = await db
    .select()
    .from(messages)
    .where(and(eq(messages.id, messageId), eq(messages.chatId, chatId)))
    .get();
  if (!target) return c.json({ error: { code: 'not_found', message: '消息不存在' } }, 404);
  if (target.role !== 'user') {
    return c.json({ error: { code: 'invalid', message: '只能编辑用户消息' } }, 422);
  }

  const model = await db.select().from(models).where(eq(models.id, parsed.data.modelId)).get();
  if (!model || !model.enabled) {
    return c.json({ error: { code: 'model_unavailable', message: '该模型不可用' } }, 422);
  }

  const later = await db
    .select({ id: messages.id })
    .from(messages)
    .where(and(eq(messages.chatId, chatId), gt(messages.id, messageId)));
  for (const m of later) await deleteUserMessageFiles(user.id, m.id);
  if (later.length > 0) {
    await db.delete(messages).where(and(eq(messages.chatId, chatId), gt(messages.id, messageId)));
  }

  const now = Date.now();
  await db.update(messages).set({ content: parsed.data.content, modelId: model.id }).where(eq(messages.id, messageId));
  await db.update(chats).set({ updatedAt: now }).where(eq(chats.id, chatId));

  const context = await db
    .select({ id: messages.id, role: messages.role, content: messages.content })
    .from(messages)
    .where(and(eq(messages.chatId, chatId), gte(messages.id, 0)))
    .orderBy(asc(messages.id));

  const turns: Turn[] = [
    ...(chat.systemPrompt ? [{ role: 'system' as const, content: chat.systemPrompt }] : []),
    ...(await buildStoredTurns(context)),
  ];

  return streamAssistantReply(c, chatId, model, turns, { userMessageId: messageId });
});

messagesRoute.post('/:id/regenerate', async (c) => {
  const user = c.get('user');
  const chatId = Number(c.req.param('id'));
  if (!Number.isFinite(chatId)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const parsed = z
    .object({ modelId: z.number().int().positive() })
    .safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }

  const chat = await db
    .select()
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
    .get();
  if (!chat) return c.json({ error: { code: 'not_found', message: '会话不存在' } }, 404);

  const model = await db.select().from(models).where(eq(models.id, parsed.data.modelId)).get();
  if (!model || !model.enabled) {
    return c.json({ error: { code: 'model_unavailable', message: '该模型不可用' } }, 422);
  }

  const allMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.chatId, chatId))
    .orderBy(asc(messages.id));

  const last = allMessages[allMessages.length - 1];
  if (!last) {
    return c.json({ error: { code: 'empty_chat', message: '没有可重新生成的内容' } }, 422);
  }

  // 丢弃末尾的 AI 回答(若有),用相同上下文重新请求。
  let context = allMessages;
  if (last.role === 'assistant') {
    await db.delete(messages).where(eq(messages.id, last.id));
    context = allMessages.slice(0, -1);
  }

  if (!context.some((m) => m.role === 'user')) {
    return c.json({ error: { code: 'no_user_message', message: '没有可重新生成的提问' } }, 422);
  }

  await db.update(chats).set({ updatedAt: Date.now() }).where(eq(chats.id, chatId));

  const turns: Turn[] = [
    ...(chat.systemPrompt ? [{ role: 'system' as const, content: chat.systemPrompt }] : []),
    ...(await buildStoredTurns(context)),
  ];

  return streamAssistantReply(c, chatId, model, turns, { userMessageId: null });
});

export default messagesRoute;
