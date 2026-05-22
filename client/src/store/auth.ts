import type { PublicUser, LoginRequest, RegisterRequest } from '@echo/shared';
import { create } from 'zustand';
import { ApiFailure, authApi } from '../lib/api';

const STORAGE_KEY = 'echo:user';

function readStoredUser(): PublicUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PublicUser) : null;
  } catch {
    return null;
  }
}

function storeUser(user: PublicUser | null) {
  if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  else localStorage.removeItem(STORAGE_KEY);
}

interface AuthState {
  user: PublicUser | null;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  bootstrapAvailable: boolean | null;
  loadMe: () => Promise<PublicUser | null>;
  checkBootstrap: () => Promise<boolean>;
  login: (body: LoginRequest) => Promise<void>;
  register: (body: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const storedUser = readStoredUser();

export const useAuthStore = create<AuthState>((set) => ({
  user: storedUser,
  loading: false,
  initialized: storedUser !== null,
  error: null,
  bootstrapAvailable: null,
  async loadMe() {
    set({ loading: true, error: null });
    try {
      const { user } = await authApi.me();
      storeUser(user);
      set({ user, loading: false, initialized: true });
      return user;
    } catch (err) {
      if (err instanceof ApiFailure && err.status === 401) {
        storeUser(null);
        set({ user: null, loading: false, initialized: true });
        return null;
      }
      set({ loading: false, initialized: true });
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
      storeUser(user);
      set({ user, loading: false, initialized: true });
    } catch (err) {
      storeUser(null);
      set({ error: err instanceof Error ? err.message : '登录失败', user: null, loading: false, initialized: true });
      throw err;
    }
  },
  async register(body) {
    set({ loading: true, error: null });
    try {
      const { user } = await authApi.register(body);
      storeUser(user);
      set({ user, loading: false, initialized: true });
    } catch (err) {
      storeUser(null);
      set({ error: err instanceof Error ? err.message : '注册失败', user: null, loading: false, initialized: true });
      throw err;
    }
  },
  async logout() {
    await authApi.logout().catch(() => undefined);
    storeUser(null);
    set({ user: null, initialized: true });
  },
}));
