import { env } from "./env.ts";

/**
 * Database configuration. No driver-specific settings live
 * here - connection pooling and SSL are expressed in
 * driver-neutral terms and translated by database.client.ts.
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
    // Applied by the chosen driver (see database/README notes
    // in docs/decisions/001-database-choice.md).
    statementTimeoutMs: 30_000,
  },
} as const;

export type DatabaseConfig = typeof databaseConfig;
