import type { SqlClient } from "./database.types.ts";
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
}
