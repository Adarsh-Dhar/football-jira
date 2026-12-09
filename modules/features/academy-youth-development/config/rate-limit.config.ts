/**
 * Rate-limit policy. Values are consumed by
 * middleware/rate-limit.ts (rateLimit, strictRateLimit,
 * uploadRateLimit, publicApplicationRateLimit).
 */
export const rateLimitConfig = {
  api: {
    windowMs: 60_000,
    maxRequests: 300,
  },

  strict: {
    // Auth-sensitive operations.
    windowMs: 60_000,
    maxRequests: 30,
  },

  upload: {
    windowMs: 60_000,
    maxRequests: 20,
  },

  search: {
    windowMs: 60_000,
    maxRequests: 60,
  },

  publicApplication: {
    // Unauthenticated trial applications.
    windowMs: 15 * 60_000,
    maxRequests: 10,
  },
} as const;

export type RateLimitConfig = typeof rateLimitConfig;
