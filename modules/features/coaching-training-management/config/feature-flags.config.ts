import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  coachJobs: env().FEATURE_COACH_JOBS ?? isDev,

  sessionEvents: env().FEATURE_SESSION_EVENTS ?? isDev,

  // Always-on safety features.
  sessionPlanApproval: true,
  attendanceAuditTrail: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
