import type {
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";

interface Bucket {
  timestamps: number[];
}

export interface RateLimitOptions {
  windowMs: number;
  limit: number;
  keyPrefix?: string;
  keyGenerator?: (req: Request) => string;
}

/**
 * In-memory sliding-window rate limiter.
 *
 * Suitable for a single instance. For multi-instance
 * deployments replace the store with Redis (e.g. rate-limiter-flexible)
 * - the keyGenerator/output contract stays the same.
 */
export function rateLimit(
  options: RateLimitOptions,
): RequestHandler {
  const buckets = new Map<string, Bucket>();

  const keyFor = (req: Request): string =>
    `${options.keyPrefix ?? "rl"}:${
      options.keyGenerator?.(req) ??
      req.auth?.userId ??
      req.ip ??
      "anonymous"
    }`;

  return (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const key = keyFor(req);

    const bucket = buckets.get(key) ?? {
      timestamps: [],
    };

    bucket.timestamps = bucket.timestamps.filter(
      (t) => t > cutoff,
    );

    if (bucket.timestamps.length >= options.limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(
          (bucket.timestamps[0]! + options.windowMs - now) /
            1000,
        ),
      );

      res.setHeader("Retry-After", retryAfterSeconds);
      res.status(429).json({
        error: "Too many requests",
        code: "rate_limited",
        retryAfterSeconds,
      });
      return;
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);

    // Opportunistic cleanup so the map cannot grow unbounded.
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets) {
        if (b.timestamps.every((t) => t <= cutoff)) {
          buckets.delete(k);
        }
      }
    }

    next();
  };
}

export const strictRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyPrefix: "academy-strict",
});

export const uploadRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  keyPrefix: "academy-upload",
});

export const publicApplicationRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 5,
  keyPrefix: "academy-public",
});
