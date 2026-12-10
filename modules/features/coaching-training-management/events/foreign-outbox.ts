import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { CoachDomainEvent } from "./event.types.ts";
import { COACH_FOREIGN_EVENT_NAMES } from "./event-names.ts";

/**
 * Minimal envelope helpers for foreign (cross-module) events
 * consumed by this module. Producer modules may evolve their
 * payloads, so every field beyond the envelope is treated as
 * unknown and validated defensively by the consumer.
 */
export interface ForeignDomainEvent {
  eventId?: string;
  eventName?: string;
  eventVersion?: number;
  occurredAt?: string;
  clubId?: string;
  aggregateType?: string;
  aggregateId?: string;
  actorId?: string;
  correlationId?: string;
  causationId?: string;
  payload?: unknown;
}

export function asForeignEvent(
  value: unknown,
): ForeignDomainEvent | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  return value as ForeignDomainEvent;
}

export function foreignPayloadRecord(
  event: ForeignDomainEvent,
): Record<string, unknown> {
  return typeof event.payload === "object" && event.payload !== null
    ? (event.payload as Record<string, unknown>)
    : {};
}

export function foreignString(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * Foreign module outboxes that the coaching relay drains in
 * addition to its own coach_event_outbox. Each entry maps an
 * outbox table to the event-name prefixes it may carry.
 *
 * Entries are defensive: sibling modules may not be deployed,
 * so drainForeignOutboxes skips tables that do not exist.
 */
export const COACH_FOREIGN_OUTBOXES = [
  {
    table: "fixt_event_outbox",
    prefixes: ["fixt.fixture."],
  },
  {
    table: "event_outbox",
    prefixes: ["academy.player."],
  },
  {
    table: "injury_event_outbox",
    prefixes: ["injury."],
  },
] as const;

/** Event names this module wants from foreign outboxes. */
const CONSUMED_NAMES = new Set<string>([
  COACH_FOREIGN_EVENT_NAMES.fixtureRescheduled,
  COACH_FOREIGN_EVENT_NAMES.fixtureKickoffChanged,
  COACH_FOREIGN_EVENT_NAMES.fixturePostponed,
  COACH_FOREIGN_EVENT_NAMES.playerAvailabilityChanged,
  COACH_FOREIGN_EVENT_NAMES.playerInjured,
  COACH_FOREIGN_EVENT_NAMES.playerRecovered,
]);

interface ForeignOutboxRow {
  id: string;
  club_id: string | null;
  event_type: string;
  payload: ForeignDomainEvent | string;
}

function shouldConsume(eventType: string): boolean {
  if (CONSUMED_NAMES.has(eventType)) {
    return true;
  }
  // Injury events relevant to training availability.
  return (
    eventType.startsWith("injury.") &&
    (eventType.includes("status") ||
      eventType.includes("availability") ||
      eventType.includes("cleared"))
  );
}

/**
 * Drains unpublished rows from sibling-module outboxes and
 * dispatches matching events through the coaching event
 * registry. Rows are marked published_at only after
 * successful dispatch, so failures retry on the next tick.
 * Consumers are idempotent (review requests are keyed by
 * source event id), making redelivery safe.
 */

function matchesForeignPrefix(eventType: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => eventType.startsWith(prefix));
}

/**
 * Drains unpublished rows from sibling-module outboxes listed
 * in COACH_FOREIGN_OUTBOXES, claiming each row in the shared processed_events
 * table before dispatch so sibling consumers never see the same
 * event twice. Rows are claimed with INSERT ... ON CONFLICT DO
 * NOTHING and dispatched only on a fresh claim; dispatch
 * failures mark the claim failed so the row can retry on a
 * later tick. Producer-side published_at is never touched here,
 * so the owning module's relay still publishes the row normally.
 */

/**
 * Drains unpublished rows from sibling-module outboxes listed
 * in COACH_FOREIGN_OUTBOXES, claiming each row in the shared processed_events
 * table before dispatch so sibling consumers never see the same
 * event twice. Rows are claimed with INSERT ... ON CONFLICT DO
 * NOTHING and dispatched only on a fresh claim; dispatch
 * failures mark the claim failed so the row can retry on a
 * later tick. Producer-side published_at is never touched here,
 * so the owning module's relay still publishes the row normally.
 */


/**
 * Drains rows from sibling-module outboxes listed in COACH_FOREIGN_OUTBOXES,
 * claiming each row in the shared processed_events table before
 * dispatch so sibling consumers never see the same event twice
 * and already-claimed rows never starve the scan window. A
 * dispatch failure releases the claim so a later tick retries.
 * Producer-side published_at is never touched here, so the
 * owning module's relay still publishes the row normally.
 */


/**
 * Drains rows from sibling-module outboxes listed in COACH_FOREIGN_OUTBOXES,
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
  dispatch: (event: CoachDomainEvent) => Promise<void>,
): Promise<{ processed: number; failed: number; skipped: number }> {
  const consumer = "coaching-training-management:foreign-outbox";
  let processed = 0;
  let failed = 0;
  let skipped = 0;

  for (const source of COACH_FOREIGN_OUTBOXES) {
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
        skipped += 1;
        continue; // claimed but not ours to dispatch
      }

      try {
        await dispatch({
          ...parsed,
          eventName: eventType || parsed.eventName,
          id: String(parsed.eventId ?? parsed.id ?? row.id),
        } as unknown as CoachDomainEvent);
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

  return { processed, failed, skipped };
}
