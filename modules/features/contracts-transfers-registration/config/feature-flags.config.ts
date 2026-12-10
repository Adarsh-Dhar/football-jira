import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  ctrJobs: env().FEATURE_CTR_JOBS ?? isDev,

  ctrDomainEvents: env().FEATURE_CTR_DOMAIN_EVENTS ?? isDev,

  // Always-on safety features.
  contractApproval: true,
  registrationAuditTrail: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
