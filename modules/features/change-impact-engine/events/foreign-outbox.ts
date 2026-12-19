import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { ChangeEventService } from "../services/change-event.service.ts";
import { FOREIGN_EVENT_MAP } from "./foreign-event.consumer.ts";

/**
 * Sibling-module outboxes this engine drains. Every producer
 * module's *_event_outbox is listed so domain events become
 * impact_change_events rows; rules, assessments, affected
 * modules, action plans and workflow templates then react via
 * the normal ChangeEventService.ingestExternal path.
 */
export const FOREIGN_OUTBOXES: readonly {
  table: string;
  module: string;
  prefixes: readonly string[];
}[] = [
  { table: "event_outbox", module: "academy-youth-development", prefixes: ["academy."] },
  { table: "aiops_event_outbox", module: "ai-football-operations-intelligence", prefixes: ["aiops."] },
  { table: "autom_event_outbox", module: "ai-manager-automation", prefixes: ["autom."] },
  { table: "cmd_event_outbox", module: "club-command-centre", prefixes: ["cmd."] },
  { table: "ethics_event_outbox", module: "club-ethics-conduct-compliance", prefixes: ["ethics."] },
  { table: "cevent_event_outbox", module: "club-events-hospitality-community-engagement", prefixes: ["cevent."] },
  { table: "sop_event_outbox", module: "club-knowledge-standard-operating-procedures", prefixes: ["sop."] },
  { table: "gov_event_outbox", module: "club-structure-hierarchy-governance", prefixes: ["gov."] },
  { table: "coach_event_outbox", module: "coaching-training-management", prefixes: ["academy.", "coach.", "fixt."] },
  { table: "comms_event_outbox", module: "communication-internal-collaboration", prefixes: ["comms."] },
  { table: "ctr_event_outbox", module: "contracts-transfers-registration", prefixes: ["ctr."] },
  { table: "dep_event_outbox", module: "cross-department-dependency-engine", prefixes: ["dep."] },
  { table: "dept_event_outbox", module: "department-management", prefixes: ["dept."] },
  { table: "fac_event_outbox", module: "facilities-infrastructure-maintenance", prefixes: ["fac."] },
  { table: "fin_event_outbox", module: "finance-budgets-club-expenditure", prefixes: ["fin."] },
  { table: "fixt_event_outbox", module: "fixture-matchweek-manager", prefixes: ["fixt."] },
  { table: "injury_event_outbox", module: "injury-management-rehabilitation", prefixes: ["injury."] },
  { table: "kit_event_outbox", module: "kit-equipment-management", prefixes: ["kit."] },
  { table: "comp_event_outbox", module: "match-officials-competition-administration", prefixes: ["comp."] },
  { table: "mday_event_outbox", module: "matchday-operations-incident-centre", prefixes: ["mday."] },
  { table: "media_event_outbox", module: "media-communications-management", prefixes: ["media."] },
  { table: "mktg_event_outbox", module: "media-marketing-club-communications", prefixes: ["mktg."] },
  { table: "medp_event_outbox", module: "medical-performance-coordination", prefixes: ["medp."] },
  { table: "nutr_event_outbox", module: "nutrition-catering-management", prefixes: ["nutr."] },
  { table: "disc_event_outbox", module: "player-discipline-fines-behaviour-management", prefixes: ["disc."] },
  { table: "perf_event_outbox", module: "player-performance-sports-science", prefixes: ["perf."] },
  { table: "ppr_event_outbox", module: "player-pr-personal-branding-reputation", prefixes: ["ppr."] },
  { table: "rel_event_outbox", module: "player-relations-management", prefixes: ["rel."] },
  { table: "welf_event_outbox", module: "player-welfare-personal-support", prefixes: ["welf."] },
  { table: "recruit_event_outbox", module: "recruitment-scouting-talent-identification", prefixes: ["recruit."] },
  { table: "season_event_outbox", module: "season-planning-long-term-strategy", prefixes: ["season."] },
  { table: "sec_event_outbox", module: "security-safety-risk-management", prefixes: ["sec."] },
  { table: "squad_event_outbox", module: "squad-player-coordination", prefixes: ["squad."] },
  { table: "hr_event_outbox", module: "staff-management-human-resources", prefixes: ["hr."] },
  { table: "elig_event_outbox", module: "suspension-player-eligibility-management", prefixes: ["elig."] },
  { table: "tact_event_outbox", module: "tactical-strategy-decision-management", prefixes: ["tact."] },
  { table: "culture_event_outbox", module: "team-culture-social-activities-team-bonding", prefixes: ["culture."] },
  { table: "accom_event_outbox", module: "travel-accommodation-relocation", prefixes: ["accom."] },
  { table: "logi_event_outbox", module: "travel-logistics-management", prefixes: ["logi."] }
];

interface ForeignOutboxRow {
  id: string;
  club_id: string | null;
  event_type?: string | null;
  event_name?: string | null;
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
 * Ingests one foreign outbox payload as an impact change event.
 * Academy events reuse the curated FOREIGN_EVENT_MAP change
 * types; every other module's event name becomes its own
 * change_type so rules can match on the raw `module.event`
 * name.
 */
async function ingestForeignEvent(
  db: SqlClient,
  source: { table: string; module: string },
  row: ForeignOutboxRow,
  parsed: Record<string, unknown>,
): Promise<void> {
  const eventName = String(
    row.event_type ?? row.event_name ??
    parsed.eventName ?? parsed.event_type ?? parsed.event_name ?? "",
  );
  if (!eventName) {
    return;
  }
  const clubId = String(row.club_id ?? parsed.clubId ?? "");
  if (!clubId) {
    return;
  }
  const payload = (parsed.payload && typeof parsed.payload === "object"
    ? parsed.payload
    : parsed) as Record<string, unknown>;
  // Fixture events nest the fixture differently per event type:
  // rescheduled/kickoff_changed carry { fixture, previousKickoff,
  // newKickoff } while postponed/cancelled carry the fixture
  // itself. Prefer the opponent name for a readable title.
  const fixtureLike =
    payload.fixture && typeof payload.fixture === "object"
      ? (payload.fixture as Record<string, unknown>)
      : payload;
  const subject =
    String(
      fixtureLike.opponent ??
        payload.title ??
        payload.playerId ??
        payload.name ??
        "",
    ) || String(parsed.aggregateId ?? row.id);
  // The aggregate id IS the originating entity (e.g. the fixture
  // id for fixt.* events); persisting it lets the Changes tab ask
  // "which events belong to this fixture?" without parsing titles.
  const sourceEntityId =
    String(parsed.aggregateId ?? parsed.aggregate_id ?? "") ||
    undefined;
  const changeType = FOREIGN_EVENT_MAP[eventName] ?? eventName;
  const service = new ChangeEventService(db);
  await service.ingestExternal(clubId, {
    title: `${eventName} (${subject})`,
    sourceModule: source.module,
    sourceRef: String(parsed.eventId ?? parsed.id ?? `${source.table}:${row.id}`),
    sourceEntityId,
    changeType,
    details: eventDetails(payload, fixtureLike, eventName),
    occurredAt: String(parsed.occurredAt ?? new Date().toISOString()),
    foreignEvent: eventName,
    foreignAggregate: `${String(parsed.aggregateType ?? "event")}:${String(parsed.aggregateId ?? "")}`,
  });
}

const FIXTURE_DETAIL_FIELDS = [
  "id",
  "opponent",
  "kickoffAt",
  "status",
  "venue",
  "homeAway",
  "competitionName",
] as const;

/**
 * Structured change details persisted on the impact_change_events
 * row so the Changes screen can show WHAT changed (previous vs new
 * kickoff, fixture identity) instead of only the event title.
 * Only well-known scalar fields are copied - free-form payload
 * content never reaches the details column.
 */
function eventDetails(
  payload: Record<string, unknown>,
  fixtureLike: Record<string, unknown>,
  eventName: string,
): Record<string, unknown> | undefined {
  const details: Record<string, unknown> = { foreignEvent: eventName };

  const previousKickoff = payload.previousKickoff ?? payload.previous_kickoff;
  const newKickoff =
    payload.newKickoff ?? payload.new_kickoff ?? payload.rescheduledTo;
  if (previousKickoff !== undefined && previousKickoff !== null) {
    details.previousKickoff = String(previousKickoff);
  }
  if (newKickoff !== undefined && newKickoff !== null) {
    details.newKickoff = String(newKickoff);
  }
  if (payload.kickoffChangeId) {
    details.kickoffChangeId = String(payload.kickoffChangeId);
  }
  if (typeof payload.reason === "string" && payload.reason.trim()) {
    details.reason = payload.reason.trim();
  }

  const fixture: Record<string, unknown> = {};
  for (const field of FIXTURE_DETAIL_FIELDS) {
    const value = fixtureLike[field];
    if (value !== undefined && value !== null && typeof value !== "object") {
      fixture[field] = value;
    }
  }
  if (Object.keys(fixture).length) {
    details.fixture = fixture;
  }

  return Object.keys(details).length > 1 ? details : undefined;
}

/**
 * Drains every sibling outbox once per row, claiming each row
 * in the shared processed_events table before ingestion so
 * redelivery and multiple consumers stay safe. A failed ingest
 * releases the claim so a later tick retries.
 */
export async function drainForeignOutboxes(
  db: SqlClient,
): Promise<{ processed: number; failed: number }> {
  const consumer = "change-impact-engine:foreign-outbox";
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
      const eventType = String(
        row.event_type ?? row.event_name ??
        parsed.eventName ?? parsed.event_type ?? parsed.event_name ?? "",
      );
      if (eventType && !matchesForeignPrefix(eventType, source.prefixes)) {
        continue; // claimed but not ours to dispatch
      }
      try {
        await ingestForeignEvent(db, source, row, parsed);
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
