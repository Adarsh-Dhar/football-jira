// Static registry of every module transactional outbox.
//
// Each feature module owns one `<prefix>_event_outbox` table
// (academy-youth-development owns the unprefixed `event_outbox`)
// and its own relay for module-local consumers. The shared relay
// (relay.ts) drains the SAME tables for shared consumers without
// touching producer-owned columns (status/published_at/
// next_attempt_at): it keeps per-row state in
// shared_event_relay_attempts / shared_event_relay_log instead, so
// module relays and the shared relay can never mark each other's
// work done.
//
// `eventColumn` names the column carrying the event name. Most
// tables use `event_type`; academy's event_outbox and the
// cmd/dep outboxes that were extended with a dedicated
// `event_name` column use that instead. In every case `payload`
// stores the full canonical envelope, which outboxRowToEvent()
// revalidates before dispatch.

export interface OutboxSource {
  /** Physical outbox table name (validated before interpolation). */
  table: string;
  /** Feature module that owns the table. */
  module: string;
  /** Column holding the event name. */
  eventColumn: "event_type" | "event_name";
}

const SRC = (
  module: string,
  table: string,
  eventColumn: "event_type" | "event_name" = "event_type",
): OutboxSource => ({ module, table, eventColumn });

export const OUTBOX_SOURCES: readonly OutboxSource[] = [
  SRC("academy-youth-development", "event_outbox", "event_name"),
  SRC("ai-football-operations-intelligence", "aiops_event_outbox"),
  SRC("ai-manager-automation", "autom_event_outbox"),
  SRC("change-impact-engine", "impact_event_outbox"),
  SRC("club-command-centre", "cmd_event_outbox", "event_name"),
  SRC("club-ethics-conduct-compliance", "ethics_event_outbox"),
  SRC("club-events-hospitality-community-engagement", "cevent_event_outbox"),
  SRC("club-knowledge-standard-operating-procedures", "sop_event_outbox"),
  SRC("club-structure-hierarchy-governance", "gov_event_outbox"),
  SRC("coaching-training-management", "coach_event_outbox"),
  SRC("communication-internal-collaboration", "comms_event_outbox"),
  SRC("contracts-transfers-registration", "ctr_event_outbox"),
  SRC("cross-department-dependency-engine", "dep_event_outbox", "event_name"),
  SRC("department-management", "dept_event_outbox"),
  SRC("facilities-infrastructure-maintenance", "fac_event_outbox"),
  SRC("finance-budgets-club-expenditure", "fin_event_outbox"),
  SRC("fixture-matchweek-manager", "fixt_event_outbox"),
  SRC("injury-management-rehabilitation", "injury_event_outbox"),
  SRC("kit-equipment-management", "kit_event_outbox"),
  SRC("match-officials-competition-administration", "comp_event_outbox"),
  SRC("matchday-operations-incident-centre", "mday_event_outbox"),
  SRC("media-communications-management", "media_event_outbox"),
  SRC("media-marketing-club-communications", "mktg_event_outbox"),
  SRC("medical-performance-coordination", "medp_event_outbox"),
  SRC("nutrition-catering-management", "nutr_event_outbox"),
  SRC("player-discipline-fines-behaviour-management", "disc_event_outbox"),
  SRC("player-performance-sports-science", "perf_event_outbox"),
  SRC("player-pr-personal-branding-reputation", "ppr_event_outbox"),
  SRC("player-relations-management", "rel_event_outbox"),
  SRC("player-welfare-personal-support", "welf_event_outbox"),
  SRC("recruitment-scouting-talent-identification", "recruit_event_outbox"),
  SRC("season-planning-long-term-strategy", "season_event_outbox"),
  SRC("security-safety-risk-management", "sec_event_outbox"),
  SRC("squad-player-coordination", "squad_event_outbox"),
  SRC("staff-management-human-resources", "hr_event_outbox"),
  SRC("suspension-player-eligibility-management", "elig_event_outbox"),
  SRC("tactical-strategy-decision-management", "tact_event_outbox"),
  SRC("team-culture-social-activities-team-bonding", "culture_event_outbox"),
  SRC("travel-accommodation-relocation", "accom_event_outbox"),
  SRC("travel-logistics-management", "logi_event_outbox"),
  // Shared operations emits its own approval lifecycle events so
  // the shared registry (and the approval back-write consumers) see
  // them through the same relay path as every module outbox.
  SRC("shared-operations", "shared_event_outbox"),
];

const TABLE_RE = /^[a-z][a-z0-9_]*$/;
const COLUMN_RE = /^[a-z][a-z0-9_]*$/;

/**
 * Table/column names are interpolated into SQL, so they must be
 * plain identifiers. The registry is static, but validate anyway
 * so a bad entry can never become an injection vector.
 */
export function assertOutboxSource(source: OutboxSource): OutboxSource {
  if (!TABLE_RE.test(source.table) || !COLUMN_RE.test(source.eventColumn)) {
    throw new Error(`Unsafe outbox source: ${source.table}`);
  }
  return source;
}
