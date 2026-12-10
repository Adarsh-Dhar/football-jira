import { env } from "./env.ts";

export const databaseConfig = {
  url: env.DATABASE_URL,
  poolSize: env.DATABASE_POOL_SIZE,
  connectionTimeoutMs: env.DATABASE_CONNECTION_TIMEOUT_MS,
  ssl: env.DATABASE_SSL,
} as const;

export type DatabaseConfig = typeof databaseConfig;
