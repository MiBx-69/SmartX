import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

/**
 * Single axios instance. The access token lives in memory only (never
 * localStorage) to reduce XSS blast radius; the refresh token is an
 * httpOnly cookie the browser sends automatically. On 401 we transparently
 * refresh once and replay the original request.
 */
/**
 * API base path. Defaults to the relative `/api/v1` (nginx/vite proxy the
 * `/api` prefix to the backend). Override with VITE_API_BASE_URL only when the
 * API lives on a different origin (e.g. https://api.example.com/api/v1).
 */
export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let accessToken: string | null = null;
let refreshing: Promise<string | null> | null = null;
type Listener = (token: string | null) => void;
const listeners = new Set<Listener>();

export function setAccessToken(token: string | null): void {
  accessToken = token;
  listeners.forEach((l) => l(token));
}
export function getAccessToken(): string | null {
  return accessToken;
}
export function onTokenChange(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

async function doRefresh(): Promise<string | null> {
  try {
    const res = await axios.post(`${API_BASE}/auth/refresh`, null, { withCredentials: true });
    const token = res.data?.data?.accessToken ?? null;
    setAccessToken(token);
    return token;
  } catch {
    setAccessToken(null);
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const isAuthCall = original?.url?.includes('/auth/');

    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      refreshing = refreshing ?? doRefresh();
      const token = await refreshing;
      refreshing = null;
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);

/** Extracts a human-readable message from an API error. */
export function apiError(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.error?.message ?? err.message ?? fallback;
  }
  return fallback;
}

/** Extracts the API error code (e.g. PHONE_TAKEN) for localized handling. */
export function apiErrorCode(err: unknown): string | null {
  if (axios.isAxiosError(err)) {
    return (err.response?.data?.error?.code as string | undefined) ?? null;
  }
  return null;
}
