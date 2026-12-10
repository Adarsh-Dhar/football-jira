import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  fixtureJobs: env().FEATURE_FIXTURE_JOBS ?? isDev,

  kickoffChangeEvents:
    env().FEATURE_KICKOFF_CHANGE_EVENTS ?? isDev,

  // Always-on safety features.
  kickoffChangeAuditTrail: true,
  matchdaySquadApproval: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
