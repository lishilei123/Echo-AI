import { Hono } from 'hono';
import { z } from 'zod';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { models } from '../db/schema.js';
import { requireAdmin, requireUser } from '../middleware/auth.js';
import { decryptSecret, encryptSecret, maskApiKey } from '../lib/crypto.js';
import { writeAudit } from '../lib/audit.js';

const modelsRoute = new Hono();

modelsRoute.get('/', requireUser, async (c) => {
  const rows = await db
    .select({
      id: models.id,
      name: models.name,
      provider: models.provider,
      enabled: models.enabled,
      sortOrder: models.sortOrder,
      vision: models.vision,
    })
    .from(models)
    .where(eq(models.enabled, true))
    .orderBy(asc(models.sortOrder), asc(models.id));

  return c.json({ models: rows });
});

const adminModels = new Hono();

const modelDiscoverSchema = z.object({
  provider: z.enum(['openai-compatible', 'anthropic']).default('openai-compatible'),
  baseURL: z.string().trim().url('baseURL 需要是合法 URL'),
  apiKey: z.string().trim().min(1, '请填写 API Key').max(500),
});

const modelInputSchema = z.object({
  name: z.string().trim().min(1, '请填写显示名').max(80),
  provider: z.enum(['openai-compatible', 'anthropic']).default('openai-compatible'),
  baseURL: z.string().trim().url('baseURL 需要是合法 URL'),
  modelId: z.string().trim().min(1, '请填写上游模型 ID').max(120),
  apiKey: z.string().trim().min(1, '请填写 API Key').max(500).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxContext: z.number().int().positive().nullable().optional(),
  enabled: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  vision: z.boolean().optional(),
});

adminModels.get('/', requireAdmin, async (c) => {
  const rows = await db.select().from(models).orderBy(asc(models.sortOrder), asc(models.id));
  return c.json({
    models: rows.map((r) => ({
      id: r.id,
      name: r.name,
      provider: r.provider,
      baseURL: r.baseURL,
      modelId: r.modelId,
      apiKeyMasked: maskApiKey(decryptSecret({ cipher: r.apiKeyCipher, iv: r.apiKeyIv, tag: r.apiKeyTag })),
      temperature: r.temperature / 100,
      maxContext: r.maxContext,
      enabled: r.enabled,
      sortOrder: r.sortOrder,
      vision: r.vision,
    })),
  });
});

adminModels.post('/discover', requireAdmin, async (c) => {
  const parsed = modelDiscoverSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }
  if (parsed.data.provider !== 'openai-compatible') {
    return c.json({ error: { code: 'unsupported_provider', message: '该 provider 暂不支持自动获取模型' } }, 422);
  }

  const url = new URL('models', parsed.data.baseURL.endsWith('/') ? parsed.data.baseURL : `${parsed.data.baseURL}/`);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${parsed.data.apiKey}` },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return c.json(
      { error: { code: 'upstream_error', message: `获取上游模型失败(${res.status})${text ? `: ${text.slice(0, 160)}` : ''}` } },
      422,
    );
  }

  const data = (await res.json().catch(() => null)) as { data?: unknown } | null;
  const rows = data && Array.isArray(data.data) ? data.data : [];
  return c.json({
    models: rows
      .map((row: unknown) => {
        if (!row || typeof row !== 'object') return null;
        const id = (row as { id?: unknown }).id;
        return typeof id === 'string' ? { id } : null;
      })
      .filter((row: { id: string } | null): row is { id: string } => row !== null)
      .sort((a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id)),
  });
});

adminModels.post('/', requireAdmin, async (c) => {
  const parsed = modelInputSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }
  if (!parsed.data.apiKey) {
    return c.json({ error: { code: 'invalid', message: '请填写 API Key', field: 'apiKey' } }, 422);
  }

  const enc = encryptSecret(parsed.data.apiKey);
  const now = Date.now();

  const row = await db
    .insert(models)
    .values({
      name: parsed.data.name,
      provider: parsed.data.provider,
      baseURL: parsed.data.baseURL,
      modelId: parsed.data.modelId,
      apiKeyCipher: enc.cipher,
      apiKeyIv: enc.iv,
      apiKeyTag: enc.tag,
      temperature: Math.round((parsed.data.temperature ?? 0.7) * 100),
      maxContext: parsed.data.maxContext ?? null,
      vision: parsed.data.vision ?? false,
      enabled: parsed.data.enabled ?? true,
      sortOrder: parsed.data.sortOrder ?? 0,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: models.id })
    .get();

  const user = c.get('user');
  await writeAudit('model.create', user.id, row.id, { name: parsed.data.name });

  return c.json({ id: row.id });
});

adminModels.patch('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  const parsed = modelInputSchema.partial().safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }

  const existing = await db.select().from(models).where(eq(models.id, id)).get();
  if (!existing) return c.json({ error: { code: 'not_found', message: '模型不存在' } }, 404);

  const patch: Partial<typeof models.$inferInsert> = { updatedAt: Date.now() };
  const p = parsed.data;
  if (p.name !== undefined) patch.name = p.name;
  if (p.provider !== undefined) patch.provider = p.provider;
  if (p.baseURL !== undefined) patch.baseURL = p.baseURL;
  if (p.modelId !== undefined) patch.modelId = p.modelId;
  if (p.temperature !== undefined) patch.temperature = Math.round(p.temperature * 100);
  if (p.maxContext !== undefined) patch.maxContext = p.maxContext ?? null;
  if (p.vision !== undefined) patch.vision = p.vision;
  if (p.enabled !== undefined) patch.enabled = p.enabled;
  if (p.sortOrder !== undefined) patch.sortOrder = p.sortOrder;
  if (p.apiKey) {
    const enc = encryptSecret(p.apiKey);
    patch.apiKeyCipher = enc.cipher;
    patch.apiKeyIv = enc.iv;
    patch.apiKeyTag = enc.tag;
  }

  await db.update(models).set(patch).where(eq(models.id, id));

  const user = c.get('user');
  await writeAudit('model.update', user.id, id, { fields: Object.keys(patch) });

  return c.body(null, 204);
});

adminModels.delete('/:id', requireAdmin, async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isFinite(id)) return c.json({ error: { code: 'invalid', message: 'id 错误' } }, 422);

  await db.delete(models).where(eq(models.id, id));

  const user = c.get('user');
  await writeAudit('model.delete', user.id, id);

  return c.body(null, 204);
});

export { modelsRoute, adminModels };
