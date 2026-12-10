import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";

/**
 * Sibling-module outboxes drained by the department-management
 * relay. Staff/people changes from staff-management-human-resources
 * are mirrored into dept_audit_logs so departmental dashboards
 * see cross-module personnel movement.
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
  payload: unknown;
}

function matchesForeignPrefix(eventType: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => eventType.startsWith(prefix));
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object") {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, unknown>;
      }
    } catch {
      /* fall through */
    }
  }
  return {};
}

/**
 * Drains sibling outbox rows once per row, claiming each in the
 * shared processed_events table before writing a dept audit
 * entry. Failed writes release the claim for a later retry.
 */
export async function drainForeignOutboxes(
  db: SqlClient,
): Promise<{ processed: number; failed: number }> {
  const consumer = "department-management:foreign-outbox";
  let processed = 0;
  let failed = 0;

  for (const source of FOREIGN_OUTBOXES) {
    const rows = await db.query<ForeignOutboxRow>(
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
        continue;
      }
      const parsed = asRecord(row.payload);
      const rec = row as unknown as Record<string, unknown>;
      const eventType = String(
        rec.event_type ?? rec.event_name ??
        parsed.eventName ?? parsed.event_type ?? parsed.event_name ?? "",
      );
      if (eventType && !matchesForeignPrefix(eventType, source.prefixes)) {
        continue;
      }
      const clubId = String(row.club_id ?? parsed.clubId ?? "");
      if (!clubId) {
        continue;
      }
      try {
        await db.query(
          `INSERT INTO dept_audit_logs
             (club_id, actor_id, action, resource_type, resource_id, metadata)
           VALUES ($1, NULL, $2, $3, $4, $5)`,
          [
            clubId,
            `foreign.${eventType}`,
            "foreign_event",
            String(parsed.aggregateId ?? row.id),
            JSON.stringify({ source: source.table, event: parsed }),
          ],
        );
        processed += 1;
      } catch {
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

