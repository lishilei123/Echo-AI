export class ApiFailure extends Error {
    status;
    error;
    constructor(status, error) {
        super(error.message);
        this.status = status;
        this.error = error;
    }
}
async function parseResponse(res) {
    if (res.status === 204)
        return undefined;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new ApiFailure(res.status, data.error ?? { code: 'request_failed', message: '请求失败' });
    }
    return data;
}
export async function api(path, init = {}) {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has('Content-Type'))
        headers.set('Content-Type', 'application/json');
    const res = await fetch(path, {
        ...init,
        headers,
        credentials: 'include',
    });
    return parseResponse(res);
}
export const authApi = {
    me: () => api('/api/auth/me'),
    login: (body) => api('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    logout: () => api('/api/auth/logout', { method: 'POST' }),
    register: (body) => api('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    bootstrapAvailable: () => api('/api/auth/bootstrap-available'),
};
export const modelApi = {
    list: () => api('/api/models'),
    adminList: () => api('/api/admin/models'),
    discover: (body) => api('/api/admin/models/discover', { method: 'POST', body: JSON.stringify(body) }),
    create: (body) => api('/api/admin/models', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) => api(`/api/admin/models/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id) => api(`/api/admin/models/${id}`, { method: 'DELETE' }),
};
export const chatApi = {
    list: (userId) => api(userId ? `/api/chats?userId=${userId}` : '/api/chats'),
    create: () => api('/api/chats', { method: 'POST' }),
    detail: (id) => api(`/api/chats/${id}`),
    update: (id, body) => api(`/api/chats/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id) => api(`/api/chats/${id}`, { method: 'DELETE' }),
};
export const inviteApi = {
    check: (token) => api(`/api/invite/check/${token}`),
    list: () => api('/api/admin/invites'),
    create: (body) => api('/api/admin/invites', { method: 'POST', body: JSON.stringify(body) }),
    revoke: (id) => api(`/api/admin/invites/${id}/revoke`, { method: 'POST' }),
};
export const userApi = {
    list: () => api('/api/admin/users'),
    update: (id, body) => api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id) => api(`/api/admin/users/${id}`, { method: 'DELETE' }),
};
