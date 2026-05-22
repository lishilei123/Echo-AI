import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { chats, messages, models } from '../db/schema.js';
import { requireUser } from '../middleware/auth.js';
import { decryptSecret } from '../lib/crypto.js';
import { getProvider, ProviderError } from '../providers/index.js';

const messagesRoute = new Hono();

messagesRoute.use('*', requireUser);

messagesRoute.post('/:id/messages', async (c) => {
  const user = c.get('user');
  const chatId = Number(c.req.param('id'));
  if (!Number.isFinite(chatId)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const parsed = z
    .object({
      modelId: z.number().int().positive(),
      content: z.string().trim().min(1, '请输入内容').max(50000),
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

  const model = await db.select().from(models).where(eq(models.id, parsed.data.modelId)).get();
  if (!model || !model.enabled) {
    return c.json({ error: { code: 'model_unavailable', message: '该模型不可用' } }, 422);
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

  if (chat.title === '新对话') {
    const title = parsed.data.content.replace(/\s+/g, ' ').slice(0, 20) || '新对话';
    await db.update(chats).set({ title, updatedAt: now }).where(eq(chats.id, chatId));
  } else {
    await db.update(chats).set({ updatedAt: now }).where(eq(chats.id, chatId));
  }

  const apiKey = decryptSecret({
    cipher: model.apiKeyCipher,
    iv: model.apiKeyIv,
    tag: model.apiKeyTag,
  });

  const turns = [
    ...(chat.systemPrompt ? [{ role: 'system' as const, content: chat.systemPrompt }] : []),
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user' as const, content: parsed.data.content },
  ];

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
      data: JSON.stringify({
        assistantMessageId: assistantMsgId,
        userMessageId: userMsgRow.id,
      }),
    });
  });
});

export default messagesRoute;
