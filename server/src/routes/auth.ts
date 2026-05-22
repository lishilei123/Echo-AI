import { Hono } from 'hono';
import { z } from 'zod';
import { count, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { users, invites } from '../db/schema.js';
import { hashPassword, validatePasswordStrength, verifyPassword } from '../lib/password.js';
import { createSession, destroySession, readSession } from '../lib/session.js';
import { writeAudit } from '../lib/audit.js';
import {
  loginRateLimit,
  noteLoginFailure,
  resetLoginAttempts,
} from '../middleware/rateLimit.js';

const auth = new Hono();

const emailSchema = z.string().email('邮箱格式不正确').max(254);
const passwordSchema = z.string().min(1, '请输入密码').max(200);

auth.get('/me', async (c) => {
  const user = await readSession(c);
  if (!user) return c.json({ error: { code: 'unauthorized', message: '未登录' } }, 401);
  return c.json({ user });
});

auth.post('/login', async (c) => {
  const parsed = z
    .object({ email: emailSchema, password: passwordSchema, remember: z.boolean().optional() })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }

  const { email, password, remember } = parsed.data;
  const key = email.toLowerCase();

  const limit = loginRateLimit(key);
  if (!limit.allowed) {
    await writeAudit('login.locked', null, null, { email: key });
    return c.json(
      {
        error: {
          code: 'locked',
          message: `登录失败次数过多,${Math.ceil(limit.retryAfterMs / 60000)} 分钟后再试`,
        },
      },
      429,
    );
  }

  const user = await db.select().from(users).where(eq(users.email, key)).get();
  if (!user || user.status === 'disabled') {
    noteLoginFailure(key);
    await writeAudit('login.failed', null, null, { email: key, reason: 'not_found_or_disabled' });
    return c.json({ error: { code: 'invalid_credentials', message: '邮箱或密码错误' } }, 401);
  }

  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) {
    noteLoginFailure(key);
    await writeAudit('login.failed', user.id, null, { email: key });
    return c.json({ error: { code: 'invalid_credentials', message: '邮箱或密码错误' } }, 401);
  }

  resetLoginAttempts(key);
  await createSession(c, user.id, !!remember);
  await writeAudit('login.success', user.id, null);

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  });
});

auth.post('/logout', async (c) => {
  const session = await readSession(c);
  await destroySession(c);
  if (session) await writeAudit('logout', session.id, null);
  return c.body(null, 204);
});

auth.post('/register', async (c) => {
  const parsed = z
    .object({
      email: emailSchema,
      password: passwordSchema,
      token: z.string().optional(),
      bootstrap: z.boolean().optional(),
    })
    .safeParse(await c.req.json().catch(() => ({})));

  if (!parsed.success) {
    return c.json({ error: { code: 'invalid', message: parsed.error.issues[0]?.message ?? '参数错误' } }, 422);
  }

  const { email, password, token, bootstrap } = parsed.data;
  const lowered = email.toLowerCase();

  const strengthErr = validatePasswordStrength(password);
  if (strengthErr) {
    return c.json({ error: { code: 'weak_password', message: strengthErr } }, 422);
  }

  const userCountRow = await db.select({ n: count() }).from(users).get();
  const userCount = userCountRow?.n ?? 0;

  let assignedRole: 'user' | 'admin' = 'user';
  let inviteRow: typeof invites.$inferSelect | undefined;

  if (userCount === 0 && bootstrap) {
    assignedRole = 'admin';
  } else {
    if (!token) {
      return c.json({ error: { code: 'invite_required', message: '需要邀请链接才能注册' } }, 422);
    }
    inviteRow = await db.select().from(invites).where(eq(invites.token, token)).get();
    if (!inviteRow) {
      return c.json({ error: { code: 'invite_invalid', message: '邀请链接无效' } }, 422);
    }
    const now = Date.now();
    if (
      inviteRow.revokedAt ||
      inviteRow.expiresAt < now ||
      inviteRow.usedCount >= inviteRow.maxUses
    ) {
      return c.json({ error: { code: 'invite_invalid', message: '邀请链接已失效或已用完' } }, 422);
    }
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, lowered)).get();
  if (existing) {
    return c.json({ error: { code: 'email_taken', message: '该邮箱已注册' } }, 422);
  }

  const passwordHash = await hashPassword(password);
  const now = Date.now();

  const insertResult = await db
    .insert(users)
    .values({
      email: lowered,
      passwordHash,
      role: assignedRole,
      status: 'active',
      createdAt: now,
      lastActiveAt: now,
    })
    .returning({ id: users.id })
    .get();

  if (inviteRow) {
    await db
      .update(invites)
      .set({ usedCount: inviteRow.usedCount + 1 })
      .where(eq(invites.id, inviteRow.id));
    await writeAudit('invite.consume', insertResult.id, inviteRow.id);
  }

  await createSession(c, insertResult.id, false);
  await writeAudit('register', insertResult.id, null, { role: assignedRole });

  return c.json({
    user: {
      id: insertResult.id,
      email: lowered,
      role: assignedRole,
      status: 'active' as const,
    },
  });
});

auth.get('/bootstrap-available', async (c) => {
  const row = await db.select({ n: count() }).from(users).get();
  return c.json({ available: (row?.n ?? 0) === 0 });
});

export default auth;
