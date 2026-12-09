import type { SqlClient } from "../database/database.types.ts";
import type { AcademyDomainEvent } from "./event.types.ts";

/**
 * Foreign module outboxes that the academy relay drains in
 * addition to its own event_outbox. Each entry maps an
 * outbox table to the event-name prefix it may carry.
 *
 * injury_event_outbox rows store the full event envelope in
 * `payload` (see injury-management-rehabilitation/events).
 */
export const FOREIGN_OUTBOXES = [
  {
    table: "injury_event_outbox",
    eventTypeColumn: "event_type",
    prefixes: ["injury."],
  },
] as const;

interface ForeignOutboxRow {
  id: string;
  club_id: string | null;
  payload: AcademyDomainEvent | string;
}

/**
 * Drains unpublished rows from sibling-module outboxes and
 * dispatches them through the academy event registry. Rows are
 * marked published_at only after successful dispatch, so
 * failures retry on the next tick. Consumer-side idempotency
 * (processed_events) makes redelivery safe.
 */
export async function drainForeignOutboxes(
  db: SqlClient,
  dispatch: (event: AcademyDomainEvent) => Promise<void>,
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
          ? (JSON.parse(row.payload) as AcademyDomainEvent)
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
