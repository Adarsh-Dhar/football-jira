import type { SqlClient } from "./database.types.ts";
import type { TransactionalClient } from "./database.transaction.ts";
import { databaseError } from "../errors/index.ts";

/**
 * Driver-neutral database client.
 *
 * The concrete pg driver lives in modules/shared/database (see
 * docs/decisions/001-database-choice.md) and is registered at
 * startup through configureDatabase(). Repositories receive a
 * SqlClient - this wrapper around it, or a test fake.
 */
export class DatabaseClient implements SqlClient {
  constructor(private readonly client: SqlClient) {}

  async query<TRow = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ) {
    try {
      return await this.client.query<TRow>(text, params);
    } catch (error) {
      throw databaseError(
        "Database query failed",
        error,
      );
    }
  }

  /**
   * Real transaction support. The wrapped pg client implements
   * TransactionalClient; delegating keeps BEGIN/COMMIT on ONE
   * connection so tenant context (app.club_id) and every
   * statement share the same transaction. Without this,
   * withTransaction() fell back to issuing BEGIN/COMMIT as
   * ordinary queries, which the pg adapter wraps per-statement -
   * silently providing NO atomicity under RLS.
   */
  async transaction<T>(
    fn: (tx: SqlClient) => Promise<T>,
  ): Promise<T> {
    const inner = this.client as Partial<TransactionalClient>;
    if (typeof inner.transaction === "function") {
      return inner.transaction(fn);
    }

    // Clients without native transactions keep the previous
    // behaviour: manual BEGIN/COMMIT through query().
    await this.query("BEGIN");
    try {
      const out = await fn(this);
      await this.query("COMMIT");
      return out;
    } catch (error) {
      await this.query("ROLLBACK").catch(() => undefined);
      throw error;
    }
  }
}
