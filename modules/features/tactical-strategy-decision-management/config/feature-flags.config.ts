import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  tactJobs: env().FEATURE_TACT_JOBS ?? isDev,

  lineupEvents: env().FEATURE_LINEUP_EVENTS ?? isDev,

  // Always-on safety features.
  lineupApproval: true,
  decisionAuditTrail: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
