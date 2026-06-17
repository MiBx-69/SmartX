import { useEffect, useState } from 'react';

export interface Uptime {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Live-ticking elapsed time since the platform launch date. */
export function useUptime(launchDate: string | undefined): Uptime {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const start = launchDate ? new Date(launchDate).getTime() : now;
  let diff = Math.max(0, Math.floor((now - start) / 1000));

  const years = Math.floor(diff / (365 * 86400));
  diff -= years * 365 * 86400;
  const months = Math.floor(diff / (30 * 86400));
  diff -= months * 30 * 86400;
  const days = Math.floor(diff / 86400);
  diff -= days * 86400;
  const hours = Math.floor(diff / 3600);
  diff -= hours * 3600;
  const minutes = Math.floor(diff / 60);
  const seconds = diff - minutes * 60;

  return { years, months, days, hours, minutes, seconds };
}
