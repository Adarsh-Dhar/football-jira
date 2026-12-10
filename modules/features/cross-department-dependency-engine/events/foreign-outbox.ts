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

function matchesForeignPrefix(eventType: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => eventType.startsWith(prefix));
}

/**
 * Drains unpublished rows from sibling-module outboxes listed
 * in FOREIGN_OUTBOXES, claiming each row in the shared processed_events
 * table before dispatch so sibling consumers never see the same
 * event twice. Rows are claimed with INSERT ... ON CONFLICT DO
 * NOTHING and dispatched only on a fresh claim; dispatch
 * failures mark the claim failed so the row can retry on a
 * later tick. Producer-side published_at is never touched here,
 * so the owning module's relay still publishes the row normally.
 */

/**
 * Drains unpublished rows from sibling-module outboxes listed
 * in FOREIGN_OUTBOXES, claiming each row in the shared processed_events
 * table before dispatch so sibling consumers never see the same
 * event twice. Rows are claimed with INSERT ... ON CONFLICT DO
 * NOTHING and dispatched only on a fresh claim; dispatch
 * failures mark the claim failed so the row can retry on a
 * later tick. Producer-side published_at is never touched here,
 * so the owning module's relay still publishes the row normally.
 */


/**
 * Drains rows from sibling-module outboxes listed in FOREIGN_OUTBOXES,
 * claiming each row in the shared processed_events table before
 * dispatch so sibling consumers never see the same event twice
 * and already-claimed rows never starve the scan window. A
 * dispatch failure releases the claim so a later tick retries.
 * Producer-side published_at is never touched here, so the
 * owning module's relay still publishes the row normally.
 */


/**
 * Drains rows from sibling-module outboxes listed in FOREIGN_OUTBOXES,
 * claiming each row in the shared processed_events table before
 * dispatch so sibling consumers never see the same event twice
 * and already-claimed rows never starve the scan window. Rows
 * whose event type does not match the source prefixes are
 * claimed and ignored. A dispatch failure releases the claim so
 * a later tick retries. Producer-side published_at is never
 * touched here, so the owning module's relay still publishes
 * the row normally.
 */
export async function drainForeignOutboxes(
  db: SqlClient,
  dispatch: (event: DependencyEngineDomainEvent) => Promise<void>,
): Promise<{ processed: number; failed: number }> {
  const consumer = "cross-department-dependency-engine:foreign-outbox";
  let processed = 0;
  let failed = 0;

  for (const source of FOREIGN_OUTBOXES) {
    const rows = await db.query<Record<string, unknown>>(
      `SELECT * FROM ${source.table} t
       WHERE NOT EXISTS (
         SELECT 1 FROM processed_events pe
         WHERE pe.consumer = $1 AND pe.event_id = $2 || ':' || t.id::text
       )
       ORDER BY t.created_at ASC
       LIMIT 50`,
      [consumer, source.table],
    );
    for (const row of rows.rows ?? rows) {
      const eventId = `${source.table}:${String(row.id)}`;
      const claimed = await db.query(
        `INSERT INTO processed_events (consumer, event_id, club_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (consumer, event_id) DO NOTHING
         RETURNING event_id`,
        [consumer, eventId, row.club_id ?? null],
      );
      const claimedRows = claimed.rows ?? claimed;
      if (!claimedRows || claimedRows.length === 0) {
        continue; // already claimed by this consumer
      }

      let parsed: Record<string, unknown> = {};
      const rawPayload = row.payload;
      try {
        const p = typeof rawPayload === "string" ? JSON.parse(rawPayload) : rawPayload;
        if (p && typeof p === "object") {
          parsed = p as Record<string, unknown>;
        }
      } catch {
        /* unparsable payloads still count as claimed */
      }
      const eventType = String(
        row.event_type ?? row.event_name ??
        parsed.eventName ?? parsed.event_type ?? parsed.event_name ?? parsed.type ?? "",
      );
      const prefixes = (source as { prefixes?: readonly string[] }).prefixes ?? [];
      if (prefixes.length > 0 && eventType && !matchesForeignPrefix(eventType, prefixes)) {
        continue; // claimed but not ours to dispatch
      }

      try {
        await dispatch({
          ...parsed,
          eventName: eventType || parsed.eventName,
          id: String(parsed.eventId ?? parsed.id ?? row.id),
        } as unknown as DependencyEngineDomainEvent);
        processed += 1;
      } catch {
        // Release the claim so a later tick retries the row.
        await db.query(
          `DELETE FROM processed_events WHERE consumer = $1 AND event_id = $2`,
          [consumer, eventId],
        ).catch(() => {});
        failed += 1;
      }
    }
  }

  return { processed, failed };
}
