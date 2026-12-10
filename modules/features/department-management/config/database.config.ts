import { env } from "./env.ts";

/**
 * Database configuration. The module reuses the shared
 * academy pool registered through configureDatabase() - this
 * config only describes connection-level expectations.
 */
export const databaseConfig = {
  url: env().DATABASE_URL,

  pool: {
    max: env().DATABASE_POOL_SIZE ?? 10,
    min: 1,
    acquireTimeoutMs:
      env().DATABASE_CONNECTION_TIMEOUT_MS ?? 10_000,
    idleTimeoutMs: 30_000,
  },

  connectionTimeoutMs:
    env().DATABASE_CONNECTION_TIMEOUT_MS ?? 10_000,

  ssl: env().DATABASE_SSL ?? false,
} as const;

export type DatabaseConfig = typeof databaseConfig;
