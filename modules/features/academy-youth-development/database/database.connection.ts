import type { SqlClient } from "./database.types.ts";
import { DatabaseClient } from "./database.client.ts";
import { databaseConfig } from "../config/index.ts";

/**
 * Connection lifecycle for the Academy database.
 *
 * The concrete connection factory is registered at startup via
 * configureDatabase() once the driver is chosen - the same
 * injection pattern used by authenticate/authorize.
 */
export type DatabaseConnectionFactory = () => Promise<SqlClient>;

let connectionFactory: DatabaseConnectionFactory | null = null;
let client: DatabaseClient | null = null;

export function configureDatabase(
  factory: DatabaseConnectionFactory,
): void {
  connectionFactory = factory;
}

export async function getDatabaseClient(): Promise<DatabaseClient> {
  if (client) {
    return client;
  }

  if (!connectionFactory) {
    throw new Error(
      "Database is not configured. Call configureDatabase() at startup.",
    );
  }

  const raw = await connectionFactory();
  client = new DatabaseClient(raw);
  return client;
}

/** Readiness probe used by health checks. */
export async function checkDatabaseReadiness(): Promise<boolean> {
  try {
    const db = await getDatabaseClient();
    await db.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

export async function closeDatabase(): Promise<void> {
  client = null;
  connectionFactory = null;
}

export { databaseConfig };
