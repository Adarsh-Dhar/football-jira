import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  squadJobs: env().FEATURE_SQUAD_JOBS ?? isDev,

  selectionEvents:
    env().FEATURE_SQUAD_SELECTION_EVENTS ?? isDev,

  // Always-on safety features.
  selectionApprovalAudit: true,
  selectionApproval: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
