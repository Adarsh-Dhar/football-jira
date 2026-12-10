import { env } from "./env.ts";

export const appConfig = {
  name: "Department Management",

  environment: env().NODE_ENV,

  apiPrefix:
    env().DEPT_API_PREFIX ??
    "/modules/department-management",

  defaultTimeZone: env().DEFAULT_TIME_ZONE,

  pagination: {
    defaultLimit: 25,
    maximumLimit: 100,
  },

  request: {
    timeoutMs: 30_000,
    trustProxy: env().TRUST_PROXY ?? false,
  },

  jobs: {
    enabled: env().DEPT_JOBS_ENABLED ?? true,
  },
} as const;

export type AppConfig = typeof appConfig;
