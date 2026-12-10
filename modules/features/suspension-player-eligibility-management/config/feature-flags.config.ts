import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  eligibilityJobs: env().FEATURE_ELIG_JOBS ?? isDev,

  eligibilityEvents:
    env().FEATURE_ELIG_EVENTS ?? isDev,

  // Always-on safety features.
  suspensionAuditTrail: true,
  restrictedApproval: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
