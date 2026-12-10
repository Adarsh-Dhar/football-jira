import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  injuryJobs: env().FEATURE_INJURY_JOBS ?? isDev,

  injuryEvents: env().FEATURE_INJURY_EVENTS ?? isDev,

  // Always-on safety features.
  clearanceApprovalWorkflow: true,
  restrictedClinicalAccess: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
