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
 * Each module defines its own HttpError class, so detect the
 * shape instead of using instanceof: business errors raised
 * inside a transaction must keep their status/code rather than
 * being masked as a generic transaction failure.
 */
function isHttpError(
  error: unknown,
): error is Error & { status: number; code: string } {
  if (!(error instanceof Error)) {
    return false;
  }
  const candidate = error as { status?: unknown; code?: unknown };
  return (
    typeof candidate.status === "number" &&
    candidate.status >= 400 &&
    candidate.status < 600 &&
    typeof candidate.code === "string"
  );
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
      if (isHttpError(error)) {
        throw error;
      }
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
    if (isHttpError(error)) {
      throw error;
    }
    throw transactionFailed(error);
  }
}
