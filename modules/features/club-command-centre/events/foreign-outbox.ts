import type { SqlClient } from "../database/index.ts";
import type { CommandCentreDomainEvent } from "./event.types.ts";

/**
 * Foreign module outboxes drained by the command-centre relay
 * in addition to cmd_event_outbox. Every sibling module's outbox is drained so cross-module
 * events surface as command-centre notifications.
 */
export const FOREIGN_OUTBOXES: readonly {
  table: string;
  prefixes: readonly string[];
}[] = [
  { table: "event_outbox", prefixes: ["academy."] },
  { table: "aiops_event_outbox", prefixes: ["aiops."] },
  { table: "autom_event_outbox", prefixes: ["autom."] },
  { table: "impact_event_outbox", prefixes: ["academy.", "attendance.", "coach.", "consent.", "contract.", "development.", "document.", "fixture.", "guardian.", "impact.", "pathway.", "player.", "registration.", "safeguarding.", "team.", "training.", "trial."] },
  { table: "ethics_event_outbox", prefixes: ["ethics."] },
  { table: "cevent_event_outbox", prefixes: ["cevent."] },
  { table: "sop_event_outbox", prefixes: ["sop."] },
  { table: "gov_event_outbox", prefixes: ["gov."] },
  { table: "coach_event_outbox", prefixes: ["academy.", "coach.", "fixt."] },
  { table: "comms_event_outbox", prefixes: ["comms."] },
  { table: "ctr_event_outbox", prefixes: ["ctr."] },
  { table: "dep_event_outbox", prefixes: ["dep."] },
  { table: "fac_event_outbox", prefixes: ["fac."] },
  { table: "fin_event_outbox", prefixes: ["fin."] },
  { table: "injury_event_outbox", prefixes: ["injury."] },
  { table: "kit_event_outbox", prefixes: ["kit."] },
  { table: "comp_event_outbox", prefixes: ["comp."] },
  { table: "mday_event_outbox", prefixes: ["mday."] },
  { table: "media_event_outbox", prefixes: ["media."] },
  { table: "mktg_event_outbox", prefixes: ["mktg."] },
  { table: "medp_event_outbox", prefixes: ["medp."] },
  { table: "nutr_event_outbox", prefixes: ["nutr."] },
  { table: "disc_event_outbox", prefixes: ["disc."] },
  { table: "perf_event_outbox", prefixes: ["perf."] },
  { table: "ppr_event_outbox", prefixes: ["ppr."] },
  { table: "rel_event_outbox", prefixes: ["rel."] },
  { table: "welf_event_outbox", prefixes: ["welf."] },
  { table: "recruit_event_outbox", prefixes: ["recruit."] },
  { table: "season_event_outbox", prefixes: ["season."] },
  { table: "sec_event_outbox", prefixes: ["sec."] },
  { table: "squad_event_outbox", prefixes: ["squad."] },
  { table: "hr_event_outbox", prefixes: ["hr."] },
  { table: "elig_event_outbox", prefixes: ["elig."] },
  { table: "tact_event_outbox", prefixes: ["tact."] },
  { table: "culture_event_outbox", prefixes: ["culture."] },
  { table: "accom_event_outbox", prefixes: ["accom."] },
  { table: "logi_event_outbox", prefixes: ["logi."] }
];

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
  dispatch: (event: CommandCentreDomainEvent) => Promise<void>,
): Promise<{ processed: number; failed: number }> {
  const consumer = "club-command-centre:foreign-outbox";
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
        } as unknown as CommandCentreDomainEvent);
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
