import { env } from "./env.ts";

export const appConfig = {
  name: "Tactical Strategy & Decision Management",

  environment: env().NODE_ENV,

  apiPrefix:
    env().TACT_API_PREFIX ??
    "/modules/tactical-strategy-decision-management",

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
