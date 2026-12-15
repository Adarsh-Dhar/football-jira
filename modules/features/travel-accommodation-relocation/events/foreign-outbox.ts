import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { AccomDomainEvent } from "./event.types.ts";

/**
 * Foreign module outboxes that the accom relay drains in
 * addition to its own accom_event_outbox. Each entry maps an
 * outbox table to the event-name prefixes it may carry.
 *
 * The contracts module currently consumes no foreign events
 * directly: academy.player.promoted is handled by
 * academy-promotion.consumer.ts inside the academy runtime,
 * which writes accom_contracts / accom_registrations rows via
 * ContractsPromotionService. The list stays empty until a
 * spec requires a accom-side subscription; the drain is still
 * wired so adding a source is a one-line change.
 */
export const FOREIGN_OUTBOXES = [
  {
    table: "fixt_event_outbox",
    prefixes: ["fixt.fixture.", "fixt.matchday_squad."],
  },
] as const;

interface ForeignOutboxRow {
  id: string;
  club_id: string | null;
  payload: AccomDomainEvent | string;
}

/**
 * Drains unpublished rows from sibling-module outboxes and
 * dispatches them through the accom event registry. Rows are
 * marked published_at only after successful dispatch, so
 * failures retry on the next tick.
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
  dispatch: (event: AccomDomainEvent) => Promise<void>,
): Promise<{ processed: number; failed: number }> {
  const consumer = "travel-accommodation-relocation:foreign-outbox";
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
        } as unknown as AccomDomainEvent);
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
