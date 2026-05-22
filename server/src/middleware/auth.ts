import type { MiddlewareHandler } from 'hono';
import { readSession, type SessionUser } from '../lib/session.js';

declare module 'hono' {
  interface ContextVariableMap {
    user: SessionUser;
  }
}

export const requireUser: MiddlewareHandler = async (c, next) => {
  const user = await readSession(c);
  if (!user) {
    return c.json({ error: { code: 'unauthorized', message: '请先登录' } }, 401);
  }
  c.set('user', user);
  await next();
};

export const requireAdmin: MiddlewareHandler = async (c, next) => {
  const user = await readSession(c);
  if (!user) {
    return c.json({ error: { code: 'unauthorized', message: '请先登录' } }, 401);
  }
  if (user.role !== 'admin') {
    return c.json({ error: { code: 'forbidden', message: '需要管理员权限' } }, 403);
  }
  c.set('user', user);
  await next();
};
