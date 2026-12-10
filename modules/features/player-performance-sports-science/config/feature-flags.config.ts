import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  perfJobs: env().FEATURE_PERF_JOBS ?? isDev,

  workloadAlertEvents:
    env().FEATURE_WORKLOAD_ALERT_EVENTS ?? isDev,

  // Always-on safety features.
  workloadAlertAuditTrail: true,
  outboxDispatch: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
