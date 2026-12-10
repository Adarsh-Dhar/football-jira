import { env } from "./env.ts";

/**
 * Module-level configuration for the dependency engine.
 * Database, auth and rate-limit concerns are owned by the
 * Academy module / shared middleware this module reuses.
 */
export const dependencyEngineConfig = {
  name: "Cross-Department Dependency Engine",

  environment: env().NODE_ENV,

  apiPrefix: "/modules/cross-department-dependency-engine",

  defaultTimeZone: env().DEFAULT_TIME_ZONE,

  jobs: {
    enabled: env().DEPENDENCY_ENGINE_JOBS_ENABLED ?? true,
    pollingIntervalMs:
      env().DEPENDENCY_ENGINE_JOBS_POLLING_INTERVAL_MS ?? 1_000,
  },

  outbox: {
    batchSize: env().DEPENDENCY_ENGINE_OUTBOX_BATCH_SIZE ?? 100,
    leaseMs: env().DEPENDENCY_ENGINE_OUTBOX_LEASE_MS ?? 60_000,
    maxAttempts:
      env().DEPENDENCY_ENGINE_OUTBOX_MAX_ATTEMPTS ?? 10,
  },

  featureEnabled: env().FEATURE_DEPENDENCY_ENGINE ?? true,

  logLevel: env().LOG_LEVEL,
} as const;

export type DependencyEngineConfig =
  typeof dependencyEngineConfig;
