import type {
  AdminModel,
  ApiError,
  AuditLogEntry,
  ChatDetail,
  ChatSummary,
  InviteSummary,
  LoginRequest,
  ModelInput,
  PublicModel,
  PublicUser,
  RegisterRequest,
  UploadedAttachment,
} from '@echo/shared';

export class ApiFailure extends Error {
  constructor(
    public readonly status: number,
    public readonly error: ApiError,
  ) {
    super(error.message);
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiFailure(res.status, data.error ?? { code: 'request_failed', message: '请求失败' });
  }
  return data as T;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });
  return parseResponse<T>(res);
}

export const authApi = {
  me: () => api<{ user: PublicUser }>('/api/auth/me'),
  login: (body: LoginRequest) => api<{ user: PublicUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => api<void>('/api/auth/logout', { method: 'POST' }),
  register: (body: RegisterRequest) =>
    api<{ user: PublicUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  bootstrapAvailable: () => api<{ available: boolean }>('/api/auth/bootstrap-available'),
};

export const modelApi = {
  list: () => api<{ models: PublicModel[] }>('/api/models'),
  adminList: () => api<{ models: AdminModel[] }>('/api/admin/models'),
  discover: (body: { provider: ModelInput['provider']; baseURL: string; apiKey: string }) =>
    api<{ models: Array<{ id: string }> }>('/api/admin/models/discover', { method: 'POST', body: JSON.stringify(body) }),
  create: (body: ModelInput) => api<{ id: number }>('/api/admin/models', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: number, body: Partial<ModelInput>) => api<void>(`/api/admin/models/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: number) => api<void>(`/api/admin/models/${id}`, { method: 'DELETE' }),
};

export const chatApi = {
  list: (userId?: number) => api<{ chats: ChatSummary[] }>(userId ? `/api/chats?userId=${userId}` : '/api/chats'),
  create: () => api<ChatSummary>('/api/chats', { method: 'POST' }),
  detail: (id: number) => api<ChatDetail>(`/api/chats/${id}`),
  update: (id: number, body: { title?: string; systemPrompt?: string | null }) =>
    api<void>(`/api/chats/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  uploadAttachment: async (id: number, file: File) => {
    const form = new FormData();
    form.set('file', file);
    const res = await fetch(`/api/chats/${id}/attachments`, {
      method: 'POST',
      body: form,
      credentials: 'include',
    });
    return parseResponse<UploadedAttachment>(res);
  },
  remove: (id: number) => api<{ deleted: number }>(`/api/chats/${id}`, { method: 'DELETE' }),
};

export const inviteApi = {
  check: (token: string) => api<{ valid: boolean; expiresAt?: number }>(`/api/invite/check/${token}`),
  list: () => api<{ invites: InviteSummary[] }>('/api/admin/invites'),
  create: (body: { maxUses?: number; ttlDays?: number }) =>
    api<InviteSummary>('/api/admin/invites', { method: 'POST', body: JSON.stringify(body) }),
  revoke: (id: number) => api<void>(`/api/admin/invites/${id}/revoke`, { method: 'POST' }),
};

export const auditApi = {
  list: (params?: { limit?: number; offset?: number }) => {
    const q = new URLSearchParams();
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.offset) q.set('offset', String(params.offset));
    const suffix = q.toString() ? `?${q}` : '';
    return api<{ logs: AuditLogEntry[] }>(`/api/admin/audit${suffix}`);
  },
};

export const userApi = {
  list: () =>
    api<{
      users: Array<PublicUser & { messageCount: number }>;
    }>('/api/admin/users'),
  update: (id: number, body: { role?: 'user' | 'admin'; status?: 'active' | 'disabled' }) =>
    api<void>(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: number) => api<void>(`/api/admin/users/${id}`, { method: 'DELETE' }),
};
