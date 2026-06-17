/**
 * Lightweight PWA install analytics backed by localStorage.
 * No external dependencies — data is purely local.
 */

export type PwaEvent =
  | 'prompt_shown'
  | 'install_clicked'
  | 'install_accepted'
  | 'install_dismissed'
  | 'already_installed'
  | 'ios_guide_shown'
  | 'unsupported_browser_shown';

const PREFIX = 'pwa_';

export function trackPwaEvent(event: PwaEvent): void {
  try {
    const countKey = `${PREFIX}${event}`;
    const timeKey = `${PREFIX}last_${event}`;
    const count = Number(localStorage.getItem(countKey) ?? 0) + 1;
    localStorage.setItem(countKey, String(count));
    localStorage.setItem(timeKey, new Date().toISOString());

    if (import.meta.env.DEV) {
      console.debug(`[PWA] ${event} (total: ${count})`);
    }
  } catch {
    // localStorage may be unavailable in private browsing — silently ignore.
  }
}

export function getPwaStats(): Record<string, number> {
  const events: PwaEvent[] = [
    'prompt_shown',
    'install_clicked',
    'install_accepted',
    'install_dismissed',
    'already_installed',
    'ios_guide_shown',
    'unsupported_browser_shown',
  ];
  const stats: Record<string, number> = {};
  for (const e of events) {
    try {
      stats[e] = Number(localStorage.getItem(`${PREFIX}${e}`) ?? 0);
    } catch {
      stats[e] = 0;
    }
  }
  return stats;
}

export function getPwaLastEvent(event: PwaEvent): string | null {
  try {
    return localStorage.getItem(`${PREFIX}last_${event}`);
  } catch {
    return null;
  }
}
