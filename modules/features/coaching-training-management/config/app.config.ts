import { env } from "./env.ts";

export const appConfig = {
  name: "Coaching & Training Manager",

  environment: env().NODE_ENV,

  apiPrefix:
    env().COACH_API_PREFIX ??
    "/modules/coaching-training-management",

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
