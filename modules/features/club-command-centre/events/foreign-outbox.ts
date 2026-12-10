import type { SqlClient } from "../database/index.ts";
import type { CommandCentreDomainEvent } from "./event.types.ts";

/**
 * Foreign module outboxes drained by the command-centre relay
 * in addition to cmd_event_outbox. No sibling module emits
 * events this module consumes yet, so the list is empty - the
 * drain loop stays so future integrations only need an entry
 * here.
 */
export const FOREIGN_OUTBOXES: readonly {
  table: string;
  eventTypeColumn: string;
  prefixes: readonly string[];
}[] = [];

interface ForeignOutboxRow {
  id: string;
  club_id: string | null;
  payload: CommandCentreDomainEvent | string;
}

/**
 * Drains unpublished rows from sibling-module outboxes and
 * dispatches them through the command-centre event registry.
 * Rows are marked published_at only after successful
 * dispatch, so failures retry on the next tick.
 */
export async function drainForeignOutboxes(
  db: SqlClient,
  dispatch: (event: CommandCentreDomainEvent) => Promise<void>,
): Promise<{ processed: number; failed: number }> {
  let processed = 0;
  let failed = 0;

  for (const source of FOREIGN_OUTBOXES) {
    const rows = await db.query<ForeignOutboxRow>(
      `SELECT id, club_id, payload FROM ${source.table}
       WHERE published_at IS NULL
       ORDER BY created_at
       LIMIT 100
       FOR UPDATE SKIP LOCKED`,
    );

    for (const row of rows.rows) {
      const event =
        typeof row.payload === "string"
          ? (JSON.parse(row.payload) as CommandCentreDomainEvent)
          : row.payload;
      try {
        await dispatch(event);
        await db.query(
          `UPDATE ${source.table}
           SET published_at = now() WHERE id = $1`,
          [row.id],
        );
        processed += 1;
      } catch {
        failed += 1;
      }
    }
  }

  return { processed, failed };
}
