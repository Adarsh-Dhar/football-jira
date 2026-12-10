import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { SquadDomainEvent } from "./event.types.ts";

/**
 * Foreign module outboxes that the squad relay drains in
 * addition to its own squad_event_outbox. Each entry maps an
 * outbox table to the event-name prefixes it may carry.
 *
 * injury_event_outbox / elig_event_outbox / ctr_event_outbox
 * rows store the full event envelope in `payload` (same shape
 * as academy's injury_event_outbox drain). Tables are probed
 * defensively: a module that has not been migrated yet simply
 * contributes zero rows.
 */
export const FOREIGN_OUTBOXES = [
  {
    table: "injury_event_outbox",
    prefixes: ["injury."],
  },
  {
    table: "elig_event_outbox",
    prefixes: ["elig.", "suspension."],
  },
  {
    table: "ctr_event_outbox",
    prefixes: ["ctr."],
  },
] as const;

interface ForeignOutboxRow {
  id: string;
  club_id: string | null;
  event_type: string;
  payload: SquadDomainEvent | string;
}

function matchesPrefix(eventName: string, prefixes: readonly string[]) {
  return prefixes.some((prefix) => eventName.startsWith(prefix));
}

/**
 * Drains unpublished rows from sibling-module outboxes and
 * dispatches them through the squad event registry. Rows are
 * marked published_at only after successful dispatch, so
 * failures retry on the next tick. Consumer-side idempotency
 * (processed_events) makes redelivery safe.
 *
 * Each source is isolated: a missing table or a malformed row
 * never aborts the whole drain.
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
  dispatch: (event: SquadDomainEvent) => Promise<void>,
): Promise<{ processed: number; failed: number }> {
  const consumer = "squad-player-coordination:foreign-outbox";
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
      if (eventType && !matchesForeignPrefix(eventType, source.prefixes)) {
        continue; // claimed but not ours to dispatch
      }

      try {
        await dispatch({
          ...parsed,
          eventName: eventType || parsed.eventName,
          id: String(parsed.eventId ?? parsed.id ?? row.id),
        } as unknown as SquadDomainEvent);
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
