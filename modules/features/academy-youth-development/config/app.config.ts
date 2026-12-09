import { env } from "./env.ts";

export const appConfig = {
  name: "Academy Youth Development",

  environment: env().NODE_ENV,

  apiPrefix:
    env().ACADEMY_API_PREFIX ??
    "/modules/academy-youth-development",

  defaultTimeZone: env().DEFAULT_TIME_ZONE,

  pagination: {
    defaultLimit: 20,
    maximumLimit: 100,
  },

  request: {
    timeoutMs: 30_000,
    trustProxy: env().TRUST_PROXY ?? false,
  },
} as const;

export type AppConfig = typeof appConfig;
