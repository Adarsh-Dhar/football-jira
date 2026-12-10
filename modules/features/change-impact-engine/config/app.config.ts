import { env } from "./env.ts";

export const appConfig = {
  name: "change-impact-engine",
  environment: env.NODE_ENV,
  apiPrefix: env.IMPACT_API_PREFIX ?? "/modules/change-impact-engine",
  defaultTimeZone: env.DEFAULT_TIME_ZONE,
  jobsEnabled: env.IMPACT_JOBS_ENABLED !== false,
  outboxRelayEnabled: env.IMPACT_OUTBOX_RELAY_ENABLED !== false,
} as const;

export type AppConfig = typeof appConfig;
