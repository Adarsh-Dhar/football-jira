import { env } from "./env.ts";
import { appConfig } from "./app.config.ts";

/**
 * Feature flags for staged rollout. Flags default to enabled
 * in development and must be explicitly set elsewhere.
 */
const isDev = appConfig.environment === "development";

export const featureFlagsConfig = {
  academyEvents: env().FEATURE_ACADEMY_EVENTS ?? isDev,

  contracts: env().FEATURE_CONTRACTS ?? isDev,

  sportmonksSync:
    env().FEATURE_SPORTMONKS_SYNC ?? isDev,

  // Always-on safety features - cannot be disabled via env.
  safeguardingAuditLog: true,
  guardianConsentEnforcement: true,
} as const;

export type FeatureFlagsConfig = typeof featureFlagsConfig;
