// Single authoritative matchday-eligibility evaluation.
//
// Every route that selects or approves a player for a match must call
// this instead of re-implementing its own checks. It combines
// INDEPENDENT restrictions - none can overwrite another:
//
//   1. Squad membership status (departed / inactive / on loan).
//   2. Every current squad_availability record, per source module
//      (a single 'unavailable' blocks; 'restricted' warns).
//   3. Active suspensions read DIRECTLY from elig_suspensions, so a
//      missed or mis-named event can never let a suspended player
//      through.
//   4. Open injuries read DIRECTLY from the injury module: an injury
//      that is not recovered blocks unless a clinician's 'cleared'
//      clearance exists; a withheld clearance always blocks; an
//      injury in modified training with no clearance is a warning
//      (managed availability), never a silent pass.
//   5. Competition registration read DIRECTLY from ctr_registrations
//      for the fixture's competition: the CURRENT record (latest by
//      effective date) decides - an old 'rejected' row can never
//      override a newer 'registered' one. 'registered' passes,
//      'rejected' blocks, 'pending'/'submitted' warns, and a missing
//      registration blocks only when an active competition rule
//      requires it.
//   6. Playing entitlement read DIRECTLY from ctr_contracts: the
//      contract that is 'active' AND covers the FIXTURE date passes;
//      expired/draft-only contracts warn, or block when a competition
//      rule requires a contract. Players are NOT assumed to need a
//      contract in every competition - the rules decide.
//   7. Work permits read DIRECTLY from ctr_work_permits: per permit
//      type the CURRENT record (latest by effective date) decides -
//      an old 'refused' permit can never override a newer 'granted'
//      one. 'granted' and unexpired passes; 'refused'/expired blocks;
//      'pending' warns; missing blocks only when a rule requires a
//      permit.
//
// Competition requirements come from comp_competition_rules resolved
// by competition ID first (falling back to the display name for
// legacy rows): an ACTIVE rule with rule_key
// 'requires.player_registration', 'requires.player_contract' or
// 'requires.work_permit' makes that check mandatory for the
// competition. rule_data may carry { "required": false } to
// explicitly waive a check - but a competition with NO resolvable
// rule data leaves the requirement UNVERIFIED, never silently
// waived.
//
// Every entitlement check is evaluated against the FIXTURE's
// scheduled date (fixt_fixtures.kickoff_at), never "today": a
// contract or permit that is valid on evaluation day but expires
// before kickoff must not pass, and one that starts before kickoff
// must not fail early.
//
// Result semantics:
//   eligible     - no blockers (the player MAY be selected)
//   verified     - every mandatory check could actually be evaluated
//                  (unchecked is empty); incomplete verification is
//                  NOT the same as passing
//   canFinalize  - verified && eligible; required before a player
//                  may be finally selected or approved
//
// Data sources that cannot be read (e.g. a module table that has
// not been migrated yet) are reported in `unchecked` so callers and
// UIs can say verification was incomplete instead of implying
// everything passed.
import type { SqlClient } from "./sql-client.ts";

export type EligibilitySeverity = "blocker" | "warning";

export interface EligibilityReason {
  code: string;
  severity: EligibilitySeverity;
  source: string;
  message: string;
}

export interface MatchdayEligibility {
  playerId: string;
  /** No blockers - the player may be selected/drafted. */
  eligible: boolean;
  /** Every mandatory verification completed (unchecked is empty). */
  verified: boolean;
  /** verified && eligible - required for FINAL selection. */
  canFinalize: boolean;
  blockers: EligibilityReason[];
  warnings: EligibilityReason[];
  unchecked: string[];
  /** Fixture's scheduled date (YYYY-MM-DD); null without a fixture. */
  fixtureDate: string | null;
  /** fixt_competitions.id the evaluation was scoped to, if known. */
  competitionId: string | null;
  evaluatedAt: string;
}

export interface MatchdayEligibilityContext {
  /** fixt_fixtures.id - resolves fixture date + competition. */
  fixtureId?: string;
  /** fixt_competitions.id - alternative to fixtureId. */
  competitionId?: string;
  /** Competition display name - used when no id is available. */
  competition?: string;
  /**
   * Explicit fixture date (YYYY-MM-DD) for callers that already
   * resolved it. Normally the checker reads fixt_fixtures itself.
   */
  fixtureDate?: string;
}

export interface MatchdayEligibilityChecker {
  evaluate(
    clubId: string,
    playerId: string,
    context?: MatchdayEligibilityContext,
  ): Promise<MatchdayEligibility>;
}

interface PlayerRow {
  status: string;
}
interface AvailabilityRow {
  availability_status: string;
  source_module: string;
}
interface SuspensionRow {
  id: string;
  competition: string | null;
  competition_id?: string | null;
  reason: string;
  matches_banned?: number | null;
  starts_on?: string | null;
  ends_on?: string | null;
  /** Served-match count joined from elig_suspension_matches. */
  served_count?: number | string | null;
}
interface InjuryRow {
  id: string;
  status: string;
  clearance_status: string | null;
}
interface RegistrationRow {
  status: string;
  competition: string | null;
  competition_id?: string | null;
  effective_from?: string | null;
  created_at?: string | Date | null;
  updated_at?: string | Date | null;
}
interface ContractRow {
  status: string;
  starts_on: string | null;
  expires_on: string | null;
  created_at?: string | Date | null;
  updated_at?: string | Date | null;
}
interface WorkPermitRow {
  status: string;
  permit_type?: string | null;
  jurisdiction?: string | null;
  expires_on: string | null;
  effective_from?: string | null;
  created_at?: string | Date | null;
  updated_at?: string | Date | null;
}
interface RuleRow {
  competition: string;
  competition_id?: string | null;
  rule_key: string;
  rule_data: unknown;
}
interface FixtureResolutionRow {
  fixture_date: string | null;
  competition_id: string | null;
  competition_name: string | null;
}
interface CompetitionNameRow {
  name: string | null;
}

/** Postgres undefined_table - a module table that is not migrated. */
const UNDEFINED_TABLE = "42P01";

/**
 * Exported for sibling services that read cross-module tables
 * (e.g. squad_players for position checks) and must degrade
 * gracefully when that module has not been migrated.
 */
export function isUndefinedTable(error: unknown): boolean {
  // DatabaseClient wraps driver errors in HttpError, so the Postgres
  // SQLSTATE only survives on the cause chain - walk it.
  let cur: unknown = error;
  while (cur !== null && typeof cur === "object") {
    if ((cur as { code?: unknown }).code === UNDEFINED_TABLE) return true;
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Normalise a date-ish value to YYYY-MM-DD for comparisons. */
function dateOnly(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const s = String(value);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

/**
 * Effective date used to decide which record is CURRENT: the
 * explicit effective_from when present, else the record's creation
 * date. Rows without either sort oldest.
 */
function effectiveDate(row: {
  effective_from?: string | null;
  created_at?: string | Date | null;
}): string {
  return (
    dateOnly(row.effective_from) ??
    dateOnly(row.created_at) ??
    ""
  );
}

/** Latest record wins; ties break on updated_at then stable order. */
function compareCurrentRecords(
  a: {
    effective_from?: string | null;
    created_at?: string | Date | null;
    updated_at?: string | Date | null;
  },
  b: {
    effective_from?: string | null;
    created_at?: string | Date | null;
    updated_at?: string | Date | null;
  },
): number {
  const byEffective = effectiveDate(b).localeCompare(effectiveDate(a));
  if (byEffective !== 0) return byEffective;
  const au = dateOnly(a.updated_at) ?? "";
  const bu = dateOnly(b.updated_at) ?? "";
  if (au !== bu) return bu.localeCompare(au);
  const ac = dateOnly(a.created_at) ?? "";
  const bc = dateOnly(b.created_at) ?? "";
  return bc.localeCompare(ac);
}

/**
 * Serialises eligibility check-and-write per player. Restriction
 * writers (injury, suspension, availability, contracts) should take
 * the same lock inside their write transaction so a player cannot
 * become ineligible between evaluation and the selection update.
 * pg_advisory_xact_lock is transaction-scoped and needs no schema.
 * Writers affecting MANY players at once (e.g. competition-rule
 * changes) take the club-scoped form so ordering stays consistent.
 */
export async function acquireEligibilityLock(
  tx: SqlClient,
  clubId: string,
  playerId: string,
): Promise<void> {
  await tx.query(
    `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`,
    [`eligibility:${clubId}:${playerId}`],
  );
}

/**
 * Club-wide eligibility lock for changes that affect every player
 * in a competition (rule changes). Selection writers lock per
 * player, so this key must be acquired BEFORE any per-player lock
 * to keep a single global ordering and avoid deadlocks.
 */
export async function acquireEligibilityClubLock(
  tx: SqlClient,
  clubId: string,
): Promise<void> {
  await tx.query(
    `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`,
    [`eligibility:${clubId}:*`],
  );
}

/**
 * Lock several players in one transaction. Ids are de-duplicated
 * and sorted so two writers touching the same pair of players
 * always acquire the locks in the same order (deadlock-safe).
 * Null/undefined ids are ignored - records not (yet) linked to a
 * player have no eligibility to protect.
 */
export async function acquireEligibilityLocks(
  tx: SqlClient,
  clubId: string,
  playerIds: readonly (string | null | undefined)[],
): Promise<void> {
  const unique = [
    ...new Set(
      playerIds.filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ].sort();
  for (const playerId of unique) {
    await acquireEligibilityLock(tx, clubId, playerId);
  }
}

/**
 * Competition-scoped eligibility lock. Competition-rule updates
 * and selection finalisation both acquire this BEFORE any
 * per-player lock, so a rule change can never commit between an
 * eligibility evaluation and the selection write for the same
 * competition. Keys are the competition's authoritative id and,
 * for legacy name-only references, its display name - both are
 * locked so either identifier serialises the writers.
 */
export async function acquireEligibilityCompetitionLocks(
  tx: SqlClient,
  clubId: string,
  competitions: readonly {
    competitionId?: string | null;
    competitionName?: string | null;
  }[],
): Promise<void> {
  const keys = [
    ...new Set(
      competitions.flatMap((c) => [
        c.competitionId ? `competition:${c.competitionId}` : null,
        c.competitionName ? `name:${c.competitionName}` : null,
      ]),
    ),
  ]
    .filter((k): k is string => k !== null)
    .sort();
  for (const key of keys) {
    await tx.query(
      `SELECT pg_advisory_xact_lock(hashtextextended($1, 0))`,
      [`eligibility:${clubId}:${key}`],
    );
  }
}

/**
 * Competition values that mark a CROSS-COMPETITION ban: the player
 * is suspended everywhere, not just in one fixture's competition.
 */
const CROSS_COMPETITION_SCOPES = new Set([
  "all",
  "*",
  "any",
  "club",
  "global",
]);

/**
 * Whether an active suspension applies to the fixture being
 * evaluated. A suspension scoped to one competition must never
 * block selection in another:
 *
 *   - effective window: starts_on/ends_on bound the ban to the
 *     FIXTURE date (a ban not yet in force or already over does
 *     not apply);
 *   - cross-competition scopes ('all', '*', 'club', 'global',
 *     'any') always apply;
 *   - competition_id is AUTHORITATIVE when present - it matches
 *     only the fixture's resolved competition id, never a
 *     same-named different competition;
 *   - legacy rows without competition_id match by display name
 *     only (and only when the name is known).
 */
function suspensionApplies(
  row: SuspensionRow,
  competitionId: string | null,
  competitionName: string | null,
  fixtureDate: string,
): boolean {
  const starts = dateOnly(row.starts_on);
  if (starts !== null && starts > fixtureDate) {
    return false;
  }
  const ends = dateOnly(row.ends_on);
  if (ends !== null && ends < fixtureDate) {
    return false;
  }

  // Context-free evaluation (squad overviews, no fixture or
  // competition): there is no way to prove the suspension does
  // NOT apply, so every in-window suspension blocks.
  if (competitionId === null && competitionName === null) {
    return true;
  }

  const scope = (row.competition ?? "").trim().toLowerCase();
  if (CROSS_COMPETITION_SCOPES.has(scope)) {
    return true;
  }
  if (row.competition_id != null) {
    return (
      competitionId !== null && row.competition_id === competitionId
    );
  }
  if (row.competition === null || row.competition === "") {
    return false;
  }
  return (
    competitionName !== null && row.competition === competitionName
  );
}

const REQUIREMENT_RULES: Record<string, string> = {
  "requires.player_registration": "registration",
  "requires.player_contract": "contract",
  "requires.work_permit": "work_permit",
};

interface FixtureResolution {
  fixtureDate: string | null;
  competitionId: string | null;
  competitionName: string | null;
  problems: string[];
}

/**
 * Resolve a fixture's scheduled date and competition identity
 * (id AND display name). Shared by the checker and by selection
 * writers that must take the competition-scoped advisory lock
 * before the per-player lock.
 */
async function resolveFixtureContext(
  db: SqlClient,
  clubId: string,
  context?: MatchdayEligibilityContext,
): Promise<FixtureResolution> {
  const problems: string[] = [];
  let fixtureDate: string | null = context?.fixtureDate ?? null;
  let competitionId = context?.competitionId ?? null;
  let competitionName = context?.competition ?? null;

  try {
    if (context?.fixtureId) {
      const r = await db.query<{
        kickoff_at: string | Date | null;
        competition_id: string | null;
        name: string | null;
      }>(
        `SELECT f.kickoff_at,
                f.competition_id,
                c.name
         FROM fixt_fixtures f
         LEFT JOIN fixt_competitions c
           ON c.club_id = f.club_id AND c.id = f.competition_id
         WHERE f.club_id = $1 AND f.id = $2`,
        [clubId, context.fixtureId],
      );
      const row = r.rows[0];
      if (!row) {
        problems.push("fixture");
      } else {
        fixtureDate = dateOnly(row.kickoff_at) ?? fixtureDate;
        competitionId = competitionId ?? row.competition_id;
        competitionName = competitionName ?? row.name;
      }
    }
    if (competitionId && !competitionName) {
      const r = await db.query<CompetitionNameRow>(
        `SELECT name FROM fixt_competitions
         WHERE club_id = $1 AND id = $2`,
        [clubId, competitionId],
      );
      const row = r.rows[0];
      if (!row) {
        problems.push("competition");
      } else {
        competitionName = row.name;
      }
    } else if (!competitionId && competitionName) {
      // Callers that only know the display name still get the
      // authoritative id so id-keyed records (rules, suspensions,
      // registrations) can be matched precisely.
      const r = await db.query<{ id: string }>(
        `SELECT id FROM fixt_competitions
         WHERE club_id = $1 AND name = $2
         ORDER BY created_at LIMIT 1`,
        [clubId, competitionName],
      );
      competitionId = r.rows[0]?.id ?? null;
    }
  } catch (error) {
    if (!isUndefinedTable(error)) throw error;
    problems.push("fixture");
  }

  return { fixtureDate, competitionId, competitionName, problems };
}

/**
 * Resolve just the competition identity for lock ordering. Returns
 * nulls when the fixture/competition cannot be resolved - callers
 * then take no competition lock (the eligibility evaluation will
 * report the gap as unchecked).
 */
export async function resolveEligibilityCompetition(
  db: SqlClient,
  clubId: string,
  context?: MatchdayEligibilityContext,
): Promise<{ competitionId: string | null; competitionName: string | null }> {
  const resolved = await resolveFixtureContext(db, clubId, context);
  return {
    competitionId: resolved.competitionId,
    competitionName: resolved.competitionName,
  };
}

export interface SquadSizeLimits {
  min: number;
  max: number | null;
}

/**
 * Fallback squad-size bounds used when a competition declares no
 * active squad-size rule. A matchday squad must field a full XI,
 * and most competitions cap the matchday squad near 25.
 */
export const DEFAULT_SQUAD_MIN = 11;
export const DEFAULT_SQUAD_MAX = 25;

/**
 * Reads competition squad-size limits from comp_competition_rules.
 * Supported ACTIVE rule keys (matched by competition id first, then
 * display name, same as the entitlement rules):
 *
 *   'squad.min_size' / 'squad.max_size' - rule_data { "value": n }
 *   'squad.size'                      - rule_data { "min": n, "max": n }
 *
 * When the rules table is missing or the competition declares no
 * squad-size rule, the football defaults apply - squad size is a
 * sanity bound, not an eligibility verdict, so unresolved rules
 * never block finalisation on their own.
 */
export async function squadSizeLimits(
  db: SqlClient,
  clubId: string,
  competitionId: string | null,
  competitionName: string | null,
): Promise<SquadSizeLimits> {
  const limits: SquadSizeLimits = {
    min: DEFAULT_SQUAD_MIN,
    max: DEFAULT_SQUAD_MAX,
  };
  if (!competitionId && !competitionName) {
    return limits;
  }
  let rows: RuleRow[];
  try {
    const r = await db.query<RuleRow>(
      `SELECT competition, competition_id, rule_key, rule_data
       FROM comp_competition_rules
       WHERE club_id = $1 AND status = 'active'`,
      [clubId],
    );
    rows = r.rows;
  } catch (error) {
    if (!isUndefinedTable(error)) throw error;
    return limits;
  }

  const applicable = rows.filter((row) => {
    if (competitionId && row.competition_id === competitionId) {
      return true;
    }
    return (
      competitionName !== null &&
      row.competition === competitionName
    );
  });
  if (applicable.length === 0) {
    return limits;
  }

  for (const row of applicable) {
    const data = (row.rule_data ?? {}) as {
      min?: unknown;
      max?: unknown;
      value?: unknown;
    };
    const num = (v: unknown): number | null => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
    };
    if (row.rule_key === "squad.min_size") {
      const v = num(data.value ?? data.min);
      if (v !== null) limits.min = v;
    } else if (row.rule_key === "squad.max_size") {
      const v = num(data.value ?? data.max);
      if (v !== null) limits.max = v;
    } else if (row.rule_key === "squad.size") {
      const min = num(data.min);
      const max = num(data.max);
      if (min !== null) limits.min = min;
      if (max !== null) limits.max = max;
    }
  }
  return limits;
}

/**
 * Maximum substitutes a competition allows on the matchday sheet,
 * or null when no rule caps it (the squad-size maximum still
 * bounds the total). Supported ACTIVE rule keys:
 *
 *   'squad.max_substitutes' - rule_data { "value": n } | { "max": n }
 *   'squad.substitutes'     - rule_data { "value": n } | { "max": n }
 */
export async function squadSubstituteLimit(
  db: SqlClient,
  clubId: string,
  competitionId: string | null,
  competitionName: string | null,
): Promise<number | null> {
  if (!competitionId && !competitionName) {
    return null;
  }
  let rows: RuleRow[];
  try {
    const r = await db.query<RuleRow>(
      `SELECT competition, competition_id, rule_key, rule_data
       FROM comp_competition_rules
       WHERE club_id = $1 AND status = 'active'`,
      [clubId],
    );
    rows = r.rows;
  } catch (error) {
    if (!isUndefinedTable(error)) throw error;
    return null;
  }

  const applicable = rows.filter((row) => {
    if (competitionId && row.competition_id === competitionId) {
      return true;
    }
    return (
      competitionName !== null &&
      row.competition === competitionName
    );
  });

  let limit: number | null = null;
  for (const row of applicable) {
    if (
      row.rule_key !== "squad.max_substitutes" &&
      row.rule_key !== "squad.substitutes"
    ) {
      continue;
    }
    const data = (row.rule_data ?? {}) as {
      max?: unknown;
      value?: unknown;
    };
    const n = Number(data.value ?? data.max);
    if (Number.isFinite(n) && n >= 0) {
      limit = Math.floor(n);
    }
  }
  return limit;
}

export class DbMatchdayEligibilityChecker
  implements MatchdayEligibilityChecker
{
  constructor(private readonly db: SqlClient) {}

  /**
   * Resolve the fixture's scheduled date and competition identity.
   * Returns nulls (and reports via `problems`) when the fixture or
   * competition cannot be resolved - callers must treat that as
   * UNVERIFIED, not as "no requirements".
   */
  private async resolveFixture(
    clubId: string,
    context?: MatchdayEligibilityContext,
  ): Promise<FixtureResolution> {
    return resolveFixtureContext(this.db, clubId, context);
  }

  /**
   * Which entitlement checks the competition's ACTIVE rules make
   * mandatory. Rules are matched by competition ID first and by
   * display name for legacy rows that predate the id column.
   *
   * Returns the required-check set plus `rulesResolved`: false when
   * the rules table cannot be read at all, or when the competition
   * has NO active rules - in both cases the requirements are
   * UNVERIFIED rather than implicitly waived.
   */
  private async requiredChecks(
    clubId: string,
    competitionId: string | null,
    competitionName: string | null,
  ): Promise<{ required: Set<string>; rulesResolved: boolean }> {
    const required = new Set<string>();
    if (!competitionId && !competitionName) {
      return { required, rulesResolved: false };
    }
    let rows: RuleRow[];
    try {
      const r = await this.db.query<RuleRow>(
        `SELECT competition, competition_id, rule_key, rule_data
         FROM comp_competition_rules
         WHERE club_id = $1 AND status = 'active'`,
        [clubId],
      );
      rows = r.rows;
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
      return { required, rulesResolved: false };
    }

    const applicable = rows.filter((row) => {
      if (competitionId && row.competition_id === competitionId) {
        return true;
      }
      return (
        competitionName !== null &&
        row.competition === competitionName
      );
    });

    if (applicable.length === 0) {
      // No active rule rows for this competition: we cannot tell
      // whether registration/contract/permit are required.
      return { required, rulesResolved: false };
    }

    for (const row of applicable) {
      const check = REQUIREMENT_RULES[row.rule_key];
      if (!check) continue;
      const data = row.rule_data as { required?: boolean } | null;
      if (data && data.required === false) continue;
      required.add(check);
    }
    return { required, rulesResolved: true };
  }

  async evaluate(
    clubId: string,
    playerId: string,
    context?: MatchdayEligibilityContext,
  ): Promise<MatchdayEligibility> {
    const blockers: EligibilityReason[] = [];
    const warnings: EligibilityReason[] = [];
    const unchecked: string[] = [];
    const add = (reason: EligibilityReason) =>
      (reason.severity === "blocker" ? blockers : warnings).push(reason);

    const fixture = await this.resolveFixture(clubId, context);
    for (const problem of fixture.problems) {
      unchecked.push(problem);
    }
    // The date entitlement checks run against: the fixture's
    // scheduled date when known, else today (documented fallback -
    // callers evaluating a real fixture always pass fixtureId).
    const knownFixtureDate =
      fixture.fixtureDate ?? context?.fixtureDate ?? null;
    const fixtureDate = knownFixtureDate ?? todayIso();
    const competitionId = fixture.competitionId;
    const competitionName = fixture.competitionName;

    const { required, rulesResolved } = await this.requiredChecks(
      clubId,
      competitionId,
      competitionName,
    );
    // Competition-scoped verification is only "unchecked" when the
    // caller actually scoped the evaluation to a fixture or
    // competition. Context-free evaluations (e.g. squad overviews)
    // have no mandatory competition requirements to verify, so an
    // absent competition is not an incomplete verification there.
    const competitionScoped =
      context?.fixtureId !== undefined ||
      context?.competitionId !== undefined ||
      context?.competition !== undefined ||
      competitionId !== null ||
      competitionName !== null;
    if (!rulesResolved && competitionScoped) {
      unchecked.push("competition_rules");
    }
    if (!competitionId && !competitionName && competitionScoped) {
      unchecked.push("competition");
    }

    const [player, availability, injuries] =
      await Promise.all([
        this.db.query<PlayerRow>(
          `SELECT status FROM squad_players
           WHERE club_id = $1 AND id = $2`,
          [clubId, playerId],
        ),
        this.db.query<AvailabilityRow>(
          `SELECT availability_status, source_module
           FROM squad_availability
           WHERE club_id = $1 AND player_id = $2 AND status = 'current'`,
          [clubId, playerId],
        ),
        this.db.query<InjuryRow>(
          `SELECT i.id, i.status,
                  (SELECT c.status FROM injury_clearances c
                   WHERE c.club_id = i.club_id AND c.injury_id = i.id
                   ORDER BY c.created_at DESC LIMIT 1) AS clearance_status
           FROM injury_injuries i
           WHERE i.club_id = $1 AND i.player_id = $2
             AND i.status <> 'recovered'`,
          [clubId, playerId],
        ),
      ]);

    // Active suspensions, scoped to the fixture's competition and
    // evaluated against the fixture date. Read directly so a missed
    // or mis-named event can never let a suspended player through.
    let suspensions: SuspensionRow[] | null = null;
    try {
      const r = await this.db.query<SuspensionRow>(
        `SELECT id, competition, competition_id, reason,
                matches_banned, starts_on, ends_on
         FROM elig_suspensions
         WHERE club_id = $1 AND player_id = $2 AND status = 'active'`,
        [clubId, playerId],
      );
      suspensions = r.rows;
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
      unchecked.push("suspensions");
    }

    // Served-match counts decide how many bans remain. When the
    // matches table cannot be read the count is UNKNOWN: treat every
    // applicable suspension as fully unserved (fail closed) and
    // record the gap in `unchecked`.
    const servedBySuspension = new Map<string, number>();
    if (suspensions && suspensions.length > 0) {
      try {
        const r = await this.db.query<{
          suspension_id: string;
          served: number | string;
        }>(
          `SELECT suspension_id, COUNT(*)::int AS served
           FROM elig_suspension_matches
           WHERE club_id = $1 AND served = true
             AND suspension_id = ANY($2::uuid[])
           GROUP BY suspension_id`,
          [clubId, suspensions.map((s) => s.id)],
        );
        for (const row of r.rows) {
          servedBySuspension.set(row.suspension_id, Number(row.served));
        }
      } catch (error) {
        if (!isUndefinedTable(error)) throw error;
        unchecked.push("suspension_matches");
      }
    }

    const squadPlayer = player.rows[0];
    if (!squadPlayer) {
      add({
        code: "PLAYER_NOT_IN_SQUAD",
        severity: "blocker",
        source: "squad",
        message: "Player is not registered in this club's squad records.",
      });
    } else if (squadPlayer.status !== "active") {
      add({
        code: "PLAYER_NOT_ACTIVE",
        severity: "blocker",
        source: "squad",
        message: `Player squad status is '${squadPlayer.status}', not 'active'.`,
      });
    }

    for (const row of availability.rows) {
      if (row.availability_status === "unavailable") {
        add({
          code: "AVAILABILITY_UNAVAILABLE",
          severity: "blocker",
          source: row.source_module,
          message: `Marked unavailable by ${row.source_module}.`,
        });
      } else if (row.availability_status === "restricted") {
        add({
          code: "AVAILABILITY_RESTRICTED",
          severity: "warning",
          source: row.source_module,
          message: `Restricted availability reported by ${row.source_module}; review before selecting.`,
        });
      }
    }

    for (const row of suspensions ?? []) {
      if (
        !suspensionApplies(
          row,
          competitionId,
          competitionName,
          fixtureDate,
        )
      ) {
        continue;
      }
      const banned = row.matches_banned ?? 0;
      const served = servedBySuspension.get(row.id) ?? 0;
      const remaining = banned - served;
      if (remaining <= 0) {
        // Every banned match has been served; the row should have
        // transitioned to 'served' already - do not block on it.
        continue;
      }
      add({
        code: "ACTIVE_SUSPENSION",
        severity: "blocker",
        source: "suspension",
        message: `Serving an active suspension in ${row.competition ?? "competition"} (${row.reason}); ${remaining} of ${banned} banned match(es) remaining.`,
      });
    }

    for (const row of injuries.rows) {
      if (row.clearance_status === "cleared") continue;
      if (row.clearance_status === "withheld") {
        add({
          code: "MEDICAL_CLEARANCE_WITHHELD",
          severity: "blocker",
          source: "injury",
          message: "A clinician has withheld medical clearance.",
        });
      } else if (row.status === "modified_training") {
        add({
          code: "INJURY_MODIFIED_TRAINING",
          severity: "warning",
          source: "injury",
          message:
            "Injury in modified training without final medical clearance; confirm with the medical team.",
        });
      } else {
        add({
          code: "INJURY_NOT_CLEARED",
          severity: "blocker",
          source: "injury",
          message: `Open injury (${row.status}) without medical clearance.`,
        });
      }
    }

    // --- Entitlement checks: registration, contract, work permit ---
    // Each is evaluated only when its source table is readable;
    // a missing table lands in `unchecked`, never silently passes.
    // All date comparisons use the FIXTURE date, not today.

    const hasCompetition = competitionId !== null || competitionName !== null;

    if (hasCompetition) {
      let registrations: RegistrationRow[] | null = null;
      try {
        const r = await this.db.query<RegistrationRow>(
          `SELECT * FROM ctr_registrations
           WHERE club_id = $1 AND player_id = $2`,
          [clubId, playerId],
        );
        registrations = r.rows;
      } catch (error) {
        if (!isUndefinedTable(error)) throw error;
        unchecked.push("competition_registration");
      }

      if (registrations) {
        // Only rows applicable to THIS competition count; among
        // them the CURRENT record (latest effective date) decides,
        // so an old rejection can never mask a newer approval.
        //
        // competition_id is AUTHORITATIVE: a row that points at a
        // different competition id never matches by display name.
        // Name matching is reserved for legacy rows whose
        // competition_id is NULL. Rows whose effective_from is
        // still in the future relative to the fixture are not yet
        // applicable and cannot satisfy (or block) the check.
        const applicable = (row: RegistrationRow) =>
          row.effective_from == null ||
          row.effective_from === "" ||
          dateOnly(row.effective_from)! <= fixtureDate;
        const forCompetition = registrations
          .filter(applicable)
          .filter((row) => {
            if (row.competition_id != null) {
              return (
                competitionId !== null &&
                row.competition_id === competitionId
              );
            }
            if (
              row.competition === null ||
              row.competition === "all"
            ) {
              return true;
            }
            return (
              competitionName !== null &&
              row.competition === competitionName
            );
          })
          .sort(compareCurrentRecords);
        const current = forCompetition[0];

        if (!current) {
          if (required.has("registration")) {
            add({
              code: "REGISTRATION_MISSING",
              severity: "blocker",
              source: "contracts",
              message: `No approved registration on file for ${competitionName ?? "this competition"}, which requires one.`,
            });
          } else if (registrations.length === 0) {
            add({
              code: "REGISTRATION_UNVERIFIED",
              severity: "warning",
              source: "contracts",
              message: `No registration records on file for this player; verify ${competitionName ?? "competition"} eligibility administratively.`,
            });
          }
        } else if (current.status === "rejected") {
          add({
            code: "REGISTRATION_REJECTED",
            severity: "blocker",
            source: "contracts",
            message: `Registration for ${competitionName ?? "this competition"} was rejected.`,
          });
        } else if (current.status === "registered") {
          // Registered for this competition: satisfied.
        } else if (
          current.status === "pending" ||
          current.status === "submitted"
        ) {
          add({
            code: "REGISTRATION_PENDING",
            severity: "warning",
            source: "contracts",
            message: `Registration for ${competitionName ?? "this competition"} is ${current.status}; confirm before matchday.`,
          });
        }
      }
    }

    let contracts: ContractRow[] | null = null;
    try {
      const r = await this.db.query<ContractRow>(
        `SELECT * FROM ctr_contracts
         WHERE club_id = $1 AND player_id = $2`,
        [clubId, playerId],
      );
      contracts = r.rows;
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
      unchecked.push("contract_and_work_permit");
    }

    if (contracts) {
      // The contract that covers the FIXTURE date wins; among
      // several candidates the most recently updated is current.
      const covering = contracts
        .filter(
          (row) =>
            row.status === "active" &&
            (!row.starts_on ||
              dateOnly(row.starts_on)! <= fixtureDate) &&
            (!row.expires_on ||
              dateOnly(row.expires_on)! >= fixtureDate),
        )
        .sort(compareCurrentRecords);
      const active = covering[0];

      const lapsed = contracts.find(
        (row) =>
          row.status === "expired" ||
          (row.expires_on !== null &&
            dateOnly(row.expires_on)! < fixtureDate),
      );
      if (!active) {
        if (required.has("contract")) {
          add({
            code: "CONTRACT_REQUIRED",
            severity: "blocker",
            source: "contracts",
            message: `This competition requires an active playing contract covering ${fixtureDate} and none does.`,
          });
        } else if (lapsed) {
          add({
            code: "CONTRACT_LAPSED",
            severity: "warning",
            source: "contracts",
            message: `The player's contract has expired or does not cover ${fixtureDate}; verify entitlement administratively.`,
          });
        } else if (contracts.length === 0 && hasCompetition) {
          // "No records on file" is only meaningful relative to a
          // competition's requirements; without one it is noise.
          add({
            code: "CONTRACT_UNVERIFIED",
            severity: "warning",
            source: "contracts",
            message: "No contract records on file for this player.",
          });
        } else if (contracts.length > 0) {
          add({
            code: "CONTRACT_NOT_ACTIVE",
            severity: "warning",
            source: "contracts",
            message: `No contract is active and covers ${fixtureDate} for this player.`,
          });
        }
      }
    }

    let permits: WorkPermitRow[] | null = null;
    try {
      const r = await this.db.query<WorkPermitRow>(
        `SELECT * FROM ctr_work_permits
         WHERE club_id = $1 AND player_id = $2`,
        [clubId, playerId],
      );
      permits = r.rows;
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
      if (!unchecked.includes("contract_and_work_permit")) {
        unchecked.push("contract_and_work_permit");
      }
    }

    if (permits) {
      // A permit whose effective_from is still in the future
      // relative to the fixture is not yet applicable: it can
      // neither satisfy nor block the check for this match.
      const applicablePermits = permits.filter(
        (row) =>
          row.effective_from == null ||
          row.effective_from === "" ||
          dateOnly(row.effective_from)! <= fixtureDate,
      );

      // Resolve the CURRENT record per permit type (and jurisdiction
      // when present): an old refusal can never mask a newer grant.
      const byType = new Map<string, WorkPermitRow[]>();
      for (const row of applicablePermits) {
        const key = [
          row.permit_type ?? "default",
          row.jurisdiction ?? "",
        ].join("|");
        const list = byType.get(key) ?? [];
        list.push(row);
        byType.set(key, list);
      }
      const currentPermits = [...byType.values()].map(
        (rows) => [...rows].sort(compareCurrentRecords)[0]!,
      );

      const valid = currentPermits.find(
        (row) =>
          row.status === "granted" &&
          (!row.expires_on ||
            dateOnly(row.expires_on)! >= fixtureDate),
      );
      if (!valid) {
        // No currently-valid grant: judge by the NEWEST current
        // record overall so stale refusals cannot linger.
        const newest = [...currentPermits].sort(
          compareCurrentRecords,
        )[0];
        const refusedOrExpired = newest && (
          newest.status === "refused" ||
          newest.status === "expired" ||
          (newest.expires_on !== null &&
            dateOnly(newest.expires_on)! < fixtureDate)
        );
        const pending = currentPermits.some(
          (row) => row.status === "pending",
        );

        if (refusedOrExpired) {
          add({
            code: "WORK_PERMIT_INVALID",
            severity: "blocker",
            source: "contracts",
            message: `The player's current work permit record is '${newest!.status}'${newest!.expires_on ? ` (expired ${dateOnly(newest!.expires_on)})` : ""}.`,
          });
        } else if (required.has("work_permit")) {
          add({
            code: "WORK_PERMIT_REQUIRED",
            severity: "blocker",
            source: "contracts",
            message: `This competition requires a valid work permit covering ${fixtureDate} and none is on file.`,
          });
        } else if (pending) {
          add({
            code: "WORK_PERMIT_PENDING",
            severity: "warning",
            source: "contracts",
            message: "A work permit application is pending; confirm before matchday.",
          });
        } else if (applicablePermits.length > 0) {
          add({
            code: "WORK_PERMIT_NOT_VALID",
            severity: "warning",
            source: "contracts",
            message: `No work permit is granted and valid for ${fixtureDate}.`,
          });
        }
      }
    }

    const eligible = blockers.length === 0;
    const verified = unchecked.length === 0;

    return {
      playerId,
      eligible,
      verified,
      canFinalize: verified && eligible,
      blockers,
      warnings,
      unchecked,
      fixtureDate: knownFixtureDate,
      competitionId,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

/**
 * Derived view of a stored eligibility snapshot for API consumers.
 *
 * `provisional` is true when a selection was allowed on `eligible`
 * alone but mandatory verification was incomplete (`canFinalize`
 * false): the selection is a draft/proposal that MUST NOT be treated
 * as part of a final team sheet until re-evaluated and approved.
 */
export interface EligibilitySnapshotSummary {
  eligible: boolean | null;
  verified: boolean | null;
  canFinalize: boolean | null;
  unchecked: string[];
  /** Human-readable blocker messages from the stored evaluation. */
  blockerMessages: string[];
  /** eligible but not finalizable - verification still incomplete. */
  provisional: boolean;
}

export function summarizeEligibilitySnapshot(
  snapshot: unknown,
): EligibilitySnapshotSummary | undefined {
  if (snapshot === null || snapshot === undefined || typeof snapshot !== "object") {
    return undefined;
  }
  const s = snapshot as Partial<MatchdayEligibility>;
  const unchecked = Array.isArray(s.unchecked)
    ? s.unchecked.filter((u): u is string => typeof u === "string")
    : [];
  const canFinalize = typeof s.canFinalize === "boolean" ? s.canFinalize : null;
  const blockerMessages = Array.isArray(s.blockers)
    ? s.blockers
        .map((b) => (b && typeof b === "object" ? (b as EligibilityReason).message : null))
        .filter((m): m is string => typeof m === "string" && m.length > 0)
    : [];
  return {
    eligible: typeof s.eligible === "boolean" ? s.eligible : null,
    verified: typeof s.verified === "boolean" ? s.verified : null,
    canFinalize,
    unchecked,
    blockerMessages,
    provisional: s.eligible === true && canFinalize === false,
  };
}
