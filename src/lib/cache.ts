import { LRUCache } from "lru-cache";

const store = new LRUCache<string, { value: unknown; expires: number }>({
  max: 5000,
});

export async function cached<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) {
    return hit.value as T;
  }
  const value = await fetcher();
  store.set(key, { value, expires: now + ttlMs });
  return value;
}

export function bust(prefix: string) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

export const TTL = {
  quote: 15_000,
  intradayCandles: 30_000,
  dailyCandles: 60_000,
  news: 5 * 60_000,
  search: 10 * 60_000,
  screener: 2 * 60_000,
  marketOverview: 15_000,
};
