import { create } from 'zustand';
import { api, setAccessToken } from '@/lib/api';
import { clearCredentials, markLoggedOut } from '@/lib/rememberMe';

export interface AuthUser {
  id: string;
  phone: string;
  displayName: string | null;
  referralCode: string;
  role: string;
  balance: string;
  mustChangePassword: boolean;
}

interface AuthState {
  user: AuthUser | null;
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
  bootstrap: () => Promise<void>;
  login: (phone: string, password: string) => Promise<void>;
  register: (input: {
    phone: string;
    password: string;
    displayName?: string;
    referralCode?: string;
    acceptTerms: boolean;
  }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: AuthUser) => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  status: 'idle',

  /** Called once on app load: tries to restore a session via refresh cookie. */
  async bootstrap() {
    set({ status: 'loading' });
    try {
      const res = await api.post('/auth/refresh');
      setAccessToken(res.data.data.accessToken);
      set({ user: res.data.data.user, status: 'authenticated' });
    } catch {
      setAccessToken(null);
      set({ user: null, status: 'unauthenticated' });
    }
  },

  async login(phone, password) {
    const res = await api.post('/auth/login', { phone, password });
    setAccessToken(res.data.data.accessToken);
    set({ user: res.data.data.user, status: 'authenticated' });
  },

  async register(input) {
    const res = await api.post('/auth/register', input);
    setAccessToken(res.data.data.accessToken);
    set({ user: res.data.data.user, status: 'authenticated' });
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      clearCredentials();
      markLoggedOut();
      setAccessToken(null);
      set({ user: null, status: 'unauthenticated' });
    }
  },

  setUser(user) {
    set({ user });
  },
}));
