import {
  getDatabaseClient,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import type { JobExecutionContext } from "./job.types.ts";

export async function jobDb(): Promise<SqlClient> {
  return getDatabaseClient();
}

export async function queryRows(
  db: SqlClient,
  text: string,
  params: unknown[] = [],
): Promise<Record<string, unknown>[]> {
  const result = await db.query(text, params);
  return result.rows as Record<string, unknown>[];
}

export async function queryCount(
  db: SqlClient,
  text: string,
  params: unknown[] = [],
): Promise<number> {
  const rows = await queryRows(db, text, params);
  return Number(rows[0]?.count ?? 0);
}

/**
 * Standard shape for "find records needing attention" jobs:
 * run the query and log a compact summary. When rows are
 * found they are included (capped) so operators can see
 * exactly what the job saw.
 */
export function reportFindings(
  context: JobExecutionContext,
  label: string,
  rows: Record<string, unknown>[],
  detailLimit = 10,
): void {
  if (rows.length === 0) {
    context.logger.info(`${label}: nothing to report`);
    return;
  }

  context.logger.warn(`${label}: ${rows.length} record(s)`, {
    sample: rows.slice(0, detailLimit),
  });
}

export function reportCount(
  context: JobExecutionContext,
  label: string,
  count: number,
): void {
  context.logger.info(`${label}: ${count}`);
}
