import type { SqlClient } from "./database.types.ts";
import { transactionFailed } from "../errors/index.ts";

/**
 * Transaction helpers. Drivers that support transactions
 * (pg, Drizzle, Prisma, Knex) implement TransactionalClient;
 * this module adds BEGIN/COMMIT/ROLLBACK semantics and error
 * normalisation on top.
 */
export interface TransactionalClient extends SqlClient {
  /** Execute fn inside a transaction; rolls back on throw. */
  transaction<T>(
    fn: (tx: SqlClient) => Promise<T>,
  ): Promise<T>;
}

export function isTransactional(
  client: SqlClient,
): client is TransactionalClient {
  return typeof (client as TransactionalClient).transaction ===
    "function";
}

/**
 * Run fn atomically. Falls back to a manual BEGIN/COMMIT
 * sequence for clients that only expose query().
 */
export async function withTransaction<T>(
  client: SqlClient,
  fn: (tx: SqlClient) => Promise<T>,
): Promise<T> {
  if (isTransactional(client)) {
    try {
      return await client.transaction(fn);
    } catch (error) {
      throw transactionFailed(error);
    }
  }

  await client.query("BEGIN");

  try {
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw transactionFailed(error);
  }
}
