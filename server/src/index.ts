import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { env } from './env.js';
import { runMigrations } from './db/migrate.js';
import authRoute from './routes/auth.js';
import chatsRoute from './routes/chats.js';
import messagesRoute from './routes/messages.js';
import attachmentsRoute from './routes/attachments.js';
import { modelsRoute, adminModels } from './routes/models.js';
import { invitesRoute, adminInvites } from './routes/invites.js';
import adminUsers from './routes/users.js';
import adminAudit from './routes/audit.js';

runMigrations();

const app = new Hono();

app.use('*', logger());

app.get('/api/health', (c) => c.json({ ok: true, version: '0.1.0' }));

app.route('/api/auth', authRoute);
app.route('/api/invite', invitesRoute);
app.route('/api/models', modelsRoute);
app.route('/api/chats', messagesRoute);
app.route('/api/chats', attachmentsRoute);
app.route('/api/chats', chatsRoute);
app.route('/api/admin/models', adminModels);
app.route('/api/admin/invites', adminInvites);
app.route('/api/admin/users', adminUsers);
app.route('/api/admin/audit', adminAudit);

app.onError((err, c) => {
  console.error('[server error]', err);
  return c.json(
    { error: { code: 'internal', message: env.nodeEnv === 'production' ? '服务器错误' : err.message } },
    500,
  );
});

app.notFound((c) => c.json({ error: { code: 'not_found', message: '路径不存在' } }, 404));

const port = env.port;
serve({ fetch: app.fetch, port }, ({ port: p }) => {
  console.log(`Echo-AI server listening on http://localhost:${p}`);
  console.log(`Health: http://localhost:${p}/api/health`);
});
