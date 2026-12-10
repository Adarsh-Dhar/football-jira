import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  medpJobs: env().FEATURE_MEDP_JOBS ?? isDev,

  availabilityFeedEvents:
    env().FEATURE_AVAILABILITY_FEED_EVENTS ?? isDev,

  // Always-on safety features.
  clearanceAuditTrail: true,
  availabilityReview: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
