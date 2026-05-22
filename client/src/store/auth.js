import { create } from 'zustand';
import { authApi } from '../lib/api';
export const useAuthStore = create((set) => ({
    user: null,
    loading: false,
    error: null,
    bootstrapAvailable: null,
    async loadMe() {
        set({ loading: true, error: null });
        try {
            const { user } = await authApi.me();
            set({ user, loading: false });
            return user;
        }
        catch {
            set({ user: null, loading: false });
            return null;
        }
    },
    async checkBootstrap() {
        const { available } = await authApi.bootstrapAvailable();
        set({ bootstrapAvailable: available });
        return available;
    },
    async login(body) {
        set({ loading: true, error: null });
        try {
            const { user } = await authApi.login(body);
            set({ user, loading: false });
        }
        catch (err) {
            set({ error: err instanceof Error ? err.message : '登录失败', loading: false });
            throw err;
        }
    },
    async register(body) {
        set({ loading: true, error: null });
        try {
            const { user } = await authApi.register(body);
            set({ user, loading: false });
        }
        catch (err) {
            set({ error: err instanceof Error ? err.message : '注册失败', loading: false });
            throw err;
        }
    },
    async logout() {
        await authApi.logout().catch(() => undefined);
        set({ user: null });
    },
}));
