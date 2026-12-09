export interface PgConfig {
  url: string;
  max: number;
  ssl: boolean;
  connectionTimeoutMs: number;
  statementTimeoutMs: number;
  idleInTransactionTimeoutMs: number;
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`${name} must be a positive integer, got "${raw}"`);
  }
  return n;
}

function bool(name: string): boolean {
  return ["true", "1", "yes", "on"].includes(
    (process.env[name] ?? "").toLowerCase(),
  );
}

/** Reads the same variables the Academy env schema already declares. */
export function pgConfigFromEnv(
  urlVar = "DATABASE_URL",
): PgConfig {
  const url = process.env[urlVar];
  if (!url) {
    throw new Error(`${urlVar} is not set`);
  }
  return {
    url,
    max: int("DATABASE_POOL_SIZE", 10),
    ssl: bool("DATABASE_SSL"),
    connectionTimeoutMs: int("DATABASE_CONNECTION_TIMEOUT_MS", 10_000),
    statementTimeoutMs: int("DATABASE_STATEMENT_TIMEOUT_MS", 30_000),
    idleInTransactionTimeoutMs: int(
      "DATABASE_IDLE_IN_TX_TIMEOUT_MS",
      30_000,
    ),
  };
}
