import { randomBytes, createHmac } from 'node:crypto';
import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { sessions, users } from '../db/schema.js';
import { env, isProd } from '../env.js';

const COOKIE_NAME = 'echo_sid';
const SHORT_TTL_MS = 1000 * 60 * 60 * 8;
const REMEMBER_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function signId(id: string): string {
  const sig = createHmac('sha256', env.sessionSecret).update(id).digest('base64url');
  return `${id}.${sig}`;
}

function verifyAndExtract(raw: string): string | null {
  const dot = raw.lastIndexOf('.');
  if (dot < 0) return null;
  const id = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = createHmac('sha256', env.sessionSecret).update(id).digest('base64url');
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0 ? id : null;
}

export interface SessionUser {
  id: number;
  email: string;
  role: 'user' | 'admin';
  status: 'active' | 'disabled';
}

function getSessionCookieValues(c: Context): string[] {
  const values: string[] = [];
  const current = getCookie(c, COOKIE_NAME);
  if (current) values.push(current);

  const header = c.req.header('Cookie');
  if (!header) return values;

  for (const item of header.split(';')) {
    const [name, ...rest] = item.trim().split('=');
    if (name !== COOKIE_NAME || rest.length === 0) continue;
    const raw = rest.join('=');
    let value = raw;
    try {
      value = decodeURIComponent(raw);
    } catch {
      value = raw;
    }
    if (!values.includes(value)) values.push(value);
  }

  return values;
}

export async function createSession(c: Context, userId: number, remember: boolean): Promise<void> {
  const id = randomBytes(24).toString('base64url');
  const ttl = remember ? REMEMBER_TTL_MS : SHORT_TTL_MS;
  const now = Date.now();
  await db.insert(sessions).values({
    id,
    userId,
    expiresAt: now + ttl,
    createdAt: now,
  });
  setCookie(c, COOKIE_NAME, signId(id), {
    httpOnly: true,
    secure: isProd,
    sameSite: 'Lax',
    path: '/',
    maxAge: Math.floor(ttl / 1000),
  });
}

export async function destroySession(c: Context): Promise<void> {
  const raw = getCookie(c, COOKIE_NAME);
  if (raw) {
    const id = verifyAndExtract(raw);
    if (id) await db.delete(sessions).where(eq(sessions.id, id));
  }
  deleteCookie(c, COOKIE_NAME, { path: '/' });
}

export async function readSession(c: Context): Promise<SessionUser | null> {
  for (const raw of getSessionCookieValues(c)) {
    const id = verifyAndExtract(raw);
    if (!id) continue;

    const row = await db
      .select({
        sessionId: sessions.id,
        expiresAt: sessions.expiresAt,
        userId: users.id,
        email: users.email,
        role: users.role,
        status: users.status,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(eq(sessions.id, id))
      .get();

    if (!row) continue;
    if (row.expiresAt < Date.now()) {
      await db.delete(sessions).where(eq(sessions.id, id));
      continue;
    }
    if (row.status === 'disabled') continue;

    await db.update(users).set({ lastActiveAt: Date.now() }).where(eq(users.id, row.userId));

    return {
      id: row.userId,
      email: row.email,
      role: row.role,
      status: row.status,
    };
  }

  return null;
}
