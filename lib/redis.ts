import { Redis } from '@upstash/redis';

let redis: Redis | null = null;

export function getRedis(): Redis {
  if (!redis) {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      throw new Error('UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN env vars are required');
    }
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return redis;
}

export const KV_KEYS = {
  forecastCategories: 'forecast:categories',
  watchlist: 'watchlist:notes',
  quota: (year: number, quarter: number) => `quota:${year}:q${quarter}`,
  dealSummary: (dealId: string, date: string) => `summary:${dealId}:${date}`,
  lastUpdated: 'meta:lastUpdated',
};
