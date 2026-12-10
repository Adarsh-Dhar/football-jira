/**
 * Rate-limit policy consumed by middleware/rate-limit.ts.
 */
export const rateLimitConfig = {
  api: {
    windowMs: 60_000,
    maxRequests: 300,
  },

  strict: {
    windowMs: 60_000,
    maxRequests: 30,
  },
} as const;

export type RateLimitConfig = typeof rateLimitConfig;
