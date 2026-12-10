import { env } from "./env.ts";

/**
 * Database configuration in driver-neutral terms; the shared
 * pg pool is registered through the academy module's
 * configureDatabase() hook.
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

  options: {
    statementTimeoutMs: 30_000,
  },
} as const;

export type DatabaseConfig = typeof databaseConfig;
