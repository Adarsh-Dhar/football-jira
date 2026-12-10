import { env } from "./env.ts";

export const appConfig = {
  name: "Player Performance & Sports Science",

  environment: env().NODE_ENV,

  apiPrefix:
    env().PERF_API_PREFIX ??
    "/modules/player-performance-sports-science",

  defaultTimeZone: env().DEFAULT_TIME_ZONE,

  pagination: {
    defaultLimit: 25,
    maximumLimit: 100,
  },

  request: {
    timeoutMs: 30_000,
    trustProxy: env().TRUST_PROXY ?? false,
  },
} as const;

export type AppConfig = typeof appConfig;
