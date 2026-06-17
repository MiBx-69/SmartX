import { redis } from '../config/redis.js';

/**
 * Cache abstraction with a Redis backend or an in-memory fallback.
 * The in-memory map is process-local — fine for single-instance dev,
 * transparently upgraded to Redis when REDIS_URL is configured.
 */
interface MemoryEntry {
  value: string;
  expiresAt: number | null;
}
const memory = new Map<string, MemoryEntry>();

export const cache = {
  async get<T = unknown>(key: string): Promise<T | null> {
    if (redis) {
      const raw = await redis.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    }
    const entry = memory.get(key);
    if (!entry) return null;
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      memory.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  },

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const raw = JSON.stringify(value);
    if (redis) {
      if (ttlSeconds) await redis.set(key, raw, 'EX', ttlSeconds);
      else await redis.set(key, raw);
      return;
    }
    memory.set(key, {
      value: raw,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
    });
  },

  async del(key: string): Promise<void> {
    if (redis) await redis.del(key);
    else memory.delete(key);
  },
};
