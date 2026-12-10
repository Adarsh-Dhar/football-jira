import type { SqlClient } from "../database/index.ts";
import type { DependencyEngineDomainEvent } from "./event.types.ts";

/**
 * Foreign module outboxes that the dependency-engine relay
 * may drain in addition to its own dep_event_outbox.
 *
 * Intentionally empty: sibling outboxes (academy event_outbox,
 * injury_event_outbox, ...) are owned and drained by their
 * owning module's relay - marking their rows published here
 * would steal events from that relay. Cross-module reactions
 * to sibling events are wired by the owning module's runtime
 * (see academy-youth-development/events/outbox-runtime.ts).
 */
export const FOREIGN_OUTBOXES: readonly {
  table: string;
}[] = [];

interface ForeignOutboxRow {
  id: string;
  payload: DependencyEngineDomainEvent | string;
}

/**
 * Drains unpublished rows from sibling-module outboxes listed
 * in FOREIGN_OUTBOXES and dispatches them through the
 * dependency-engine event registry. Rows are marked
 * published_at only after successful dispatch, so failures
 * retry on the next tick. Consumer-side idempotency makes
 * redelivery safe.
 */
export async function drainForeignOutboxes(
  db: SqlClient,
  dispatch: (event: DependencyEngineDomainEvent) => Promise<void>,
): Promise<{ processed: number; failed: number }> {
  let processed = 0;
  let failed = 0;

  for (const source of FOREIGN_OUTBOXES) {
    const rows = await db.query<ForeignOutboxRow>(
      `SELECT id, payload FROM ${source.table}
       WHERE published_at IS NULL
       ORDER BY created_at
       LIMIT 100
       FOR UPDATE SKIP LOCKED`,
    );

    for (const row of rows.rows) {
      const event =
        typeof row.payload === "string"
          ? (JSON.parse(row.payload) as DependencyEngineDomainEvent)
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
