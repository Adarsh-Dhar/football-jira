import type { SqlClient } from "./database.types.ts";
import { databaseError } from "../errors/index.ts";

/**
 * Driver-neutral database client.
 *
 * The module does not ship a concrete driver yet (see
 * docs/decisions/001-database-choice.md). Repositories receive
 * a SqlClient - either this wrapper or a driver-native client
 * adapted to the same surface.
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
