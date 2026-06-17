const KEY = 'sx_remember';
const LOGOUT_KEY = 'sx_logged_out';
const TTL_MS = 48 * 60 * 60 * 1000;

interface Saved {
  phone: string;
  p: string;
  expiresAt: number;
}

export function saveCredentials(phone: string, password: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      phone,
      p: btoa(encodeURIComponent(password)),
      expiresAt: Date.now() + TTL_MS,
    } satisfies Saved));
  } catch {}
}

export function loadCredentials(): { phone: string; password: string } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Saved;
    if (Date.now() > data.expiresAt) {
      localStorage.removeItem(KEY);
      return null;
    }
    return { phone: data.phone, password: decodeURIComponent(atob(data.p)) };
  } catch {
    return null;
  }
}

export function clearCredentials(): void {
  try { localStorage.removeItem(KEY); } catch {}
}

/** Called on explicit logout — blocks auto-login until the user manually logs in again. */
export function markLoggedOut(): void {
  try { localStorage.setItem(LOGOUT_KEY, '1'); } catch {}
}

/** Called on successful manual login — re-enables future auto-login. */
export function clearLoggedOutMark(): void {
  try { localStorage.removeItem(LOGOUT_KEY); } catch {}
}

/** True if the user explicitly logged out and hasn't manually logged in since. */
export function wasExplicitlyLoggedOut(): boolean {
  try { return localStorage.getItem(LOGOUT_KEY) === '1'; } catch { return false; }
}
