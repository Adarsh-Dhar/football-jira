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
//      for the fixture's competition: 'registered' passes,
//      'rejected' blocks, 'pending'/'submitted' warns, and a missing
//      registration blocks only when an active competition rule
//      requires it.
//   6. Playing entitlement read DIRECTLY from ctr_contracts: an
//      active contract covering today passes; expired/draft-only
//      contracts warn, or block when a competition rule requires a
//      contract. Players are NOT assumed to need a contract in every
//      competition - the rules decide.
//   7. Work permits read DIRECTLY from ctr_work_permits: 'granted'
//      and unexpired passes; 'refused'/expired blocks; 'pending'
//      warns; missing blocks only when a rule requires a permit.
//
// Competition requirements come from comp_competition_rules: an
// ACTIVE rule with rule_key 'requires.player_registration',
// 'requires.player_contract' or 'requires.work_permit' makes that
// check mandatory for the competition. rule_data may carry
// { "required": false } to explicitly waive a check.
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
  eligible: boolean;
  blockers: EligibilityReason[];
  warnings: EligibilityReason[];
  unchecked: string[];
  evaluatedAt: string;
}

export interface MatchdayEligibilityContext {
  /** fixt_fixtures.id - resolves the competition automatically. */
  fixtureId?: string;
  /** fixt_competitions.id - alternative to fixtureId. */
  competitionId?: string;
  /** Competition display name - used when no id is available. */
  competition?: string;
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
  competition: string;
  reason: string;
}
interface InjuryRow {
  id: string;
  status: string;
  clearance_status: string | null;
}
interface RegistrationRow {
  status: string;
  competition: string | null;
}
interface ContractRow {
  status: string;
  starts_on: string | null;
  expires_on: string | null;
}
interface WorkPermitRow {
  status: string;
  expires_on: string | null;
}
interface RuleRow {
  rule_key: string;
  rule_data: unknown;
}
interface FixtureCompetitionRow {
  name: string | null;
}

/** Postgres undefined_table - a module table that is not migrated. */
const UNDEFINED_TABLE = "42P01";

function isUndefinedTable(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === UNDEFINED_TABLE;
}

/**
 * Serialises eligibility check-and-write per player. Restriction
 * writers (injury, suspension, availability, contracts) should take
 * the same lock inside their write transaction so a player cannot
 * become ineligible between evaluation and the selection update.
 * pg_advisory_xact_lock is transaction-scoped and needs no schema.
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

const REQUIREMENT_RULES: Record<string, string> = {
  "requires.player_registration": "registration",
  "requires.player_contract": "contract",
  "requires.work_permit": "work_permit",
};

export class DbMatchdayEligibilityChecker
  implements MatchdayEligibilityChecker
{
  constructor(private readonly db: SqlClient) {}

  /**
   * Resolve the competition display name for the evaluation
   * context. Returns null when no competition is known; callers
   * still get squad/medical/suspension checks either way.
   */
  private async resolveCompetition(
    clubId: string,
    context?: MatchdayEligibilityContext,
  ): Promise<string | null> {
    if (!context) return null;
    if (context.competition) return context.competition;

    try {
      if (context.fixtureId) {
        const r = await this.db.query<FixtureCompetitionRow>(
          `SELECT c.name
           FROM fixt_fixtures f
           LEFT JOIN fixt_competitions c
             ON c.club_id = f.club_id AND c.id = f.competition_id
           WHERE f.club_id = $1 AND f.id = $2`,
          [clubId, context.fixtureId],
        );
        return r.rows[0]?.name ?? null;
      }
      if (context.competitionId) {
        const r = await this.db.query<FixtureCompetitionRow>(
          `SELECT name FROM fixt_competitions
           WHERE club_id = $1 AND id = $2`,
          [clubId, context.competitionId],
        );
        return r.rows[0]?.name ?? null;
      }
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
    }
    return null;
  }

  /**
   * Which entitlement checks the competition's ACTIVE rules make
   * mandatory. A rule counts as requiring the check unless its
   * rule_data explicitly says { "required": false }.
   */
  private async requiredChecks(
    clubId: string,
    competition: string | null,
  ): Promise<Set<string>> {
    const required = new Set<string>();
    if (!competition) return required;
    try {
      const r = await this.db.query<RuleRow>(
        `SELECT rule_key, rule_data
         FROM comp_competition_rules
         WHERE club_id = $1 AND competition = $2 AND status = 'active'`,
        [clubId, competition],
      );
      for (const row of r.rows) {
        const check = REQUIREMENT_RULES[row.rule_key];
        if (!check) continue;
        const data = row.rule_data as { required?: boolean } | null;
        if (data && data.required === false) continue;
        required.add(check);
      }
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
      // Rules table missing: treat nothing as mandatory rather
      // than blocking every player; `unchecked` still reports it.
      required.add("__rules_unavailable__");
    }
    return required;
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

    const competition = await this.resolveCompetition(clubId, context);
    const required = await this.requiredChecks(clubId, competition);
    if (required.has("__rules_unavailable__")) {
      unchecked.push("competition_rules");
      required.delete("__rules_unavailable__");
    }

    const [player, availability, suspensions, injuries] =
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
        this.db.query<SuspensionRow>(
          `SELECT competition, reason FROM elig_suspensions
           WHERE club_id = $1 AND player_id = $2 AND status = 'active'`,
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

    for (const row of suspensions.rows) {
      add({
        code: "ACTIVE_SUSPENSION",
        severity: "blocker",
        source: "suspension",
        message: `Serving an active suspension in ${row.competition} (${row.reason}).`,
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

    if (competition) {
      let registrations: RegistrationRow[] | null = null;
      try {
        const r = await this.db.query<RegistrationRow>(
          `SELECT status, competition FROM ctr_registrations
           WHERE club_id = $1 AND player_id = $2`,
          [clubId, playerId],
        );
        registrations = r.rows;
      } catch (error) {
        if (!isUndefinedTable(error)) throw error;
        unchecked.push("competition_registration");
      }

      if (registrations) {
        const forCompetition = registrations.filter(
          (row) =>
            !row.competition ||
            row.competition === competition ||
            row.competition === "all",
        );
        const rejected = forCompetition.find(
          (row) => row.status === "rejected",
        );
        const registered = forCompetition.find(
          (row) => row.status === "registered",
        );
        const pending = forCompetition.find(
          (row) => row.status === "pending" || row.status === "submitted",
        );

        if (rejected) {
          add({
            code: "REGISTRATION_REJECTED",
            severity: "blocker",
            source: "contracts",
            message: `Registration for ${competition} was rejected.`,
          });
        } else if (registered) {
          // Registered for this competition: satisfied.
        } else if (pending) {
          add({
            code: "REGISTRATION_PENDING",
            severity: "warning",
            source: "contracts",
            message: `Registration for ${competition} is ${pending.status}; confirm before matchday.`,
          });
        } else if (required.has("registration")) {
          add({
            code: "REGISTRATION_MISSING",
            severity: "blocker",
            source: "contracts",
            message: `No approved registration on file for ${competition}, which requires one.`,
          });
        } else if (forCompetition.length === 0 && registrations.length === 0) {
          add({
            code: "REGISTRATION_UNVERIFIED",
            severity: "warning",
            source: "contracts",
            message: `No registration records on file for this player; verify ${competition} eligibility administratively.`,
          });
        }
      }
    }

    let contracts: ContractRow[] | null = null;
    try {
      const r = await this.db.query<ContractRow>(
        `SELECT status, starts_on::text, expires_on::text
         FROM ctr_contracts
         WHERE club_id = $1 AND player_id = $2`,
        [clubId, playerId],
      );
      contracts = r.rows;
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
      unchecked.push("contract_and_work_permit");
    }

    if (contracts) {
      const today = new Date().toISOString().slice(0, 10);
      const active = contracts.find(
        (row) =>
          row.status === "active" &&
          (!row.starts_on || row.starts_on <= today) &&
          (!row.expires_on || row.expires_on >= today),
      );
      const lapsed = contracts.find(
        (row) =>
          row.status === "expired" ||
          (row.expires_on !== null && row.expires_on < today),
      );
      if (!active) {
        if (required.has("contract")) {
          add({
            code: "CONTRACT_REQUIRED",
            severity: "blocker",
            source: "contracts",
            message:
              "This competition requires an active playing contract and none covers today's date.",
          });
        } else if (lapsed) {
          add({
            code: "CONTRACT_LAPSED",
            severity: "warning",
            source: "contracts",
            message: "The player's contract has expired or lapsed; verify entitlement administratively.",
          });
        } else if (contracts.length === 0 && competition) {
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
            message: "No contract is currently active for this player.",
          });
        }
      }
    }

    let permits: WorkPermitRow[] | null = null;
    try {
      const r = await this.db.query<WorkPermitRow>(
        `SELECT status, expires_on::text
         FROM ctr_work_permits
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
      const today = new Date().toISOString().slice(0, 10);
      const granted = permits.find(
        (row) =>
          row.status === "granted" &&
          (!row.expires_on || row.expires_on >= today),
      );
      const refused = permits.find((row) => row.status === "refused");
      const expired = permits.find(
        (row) =>
          row.status === "expired" ||
          (row.expires_on !== null && row.expires_on < today),
      );
      const pending = permits.find((row) => row.status === "pending");

      if (refused || expired) {
        add({
          code: "WORK_PERMIT_INVALID",
          severity: "blocker",
          source: "contracts",
          message: "A work permit for this player was refused or has expired.",
        });
      } else if (!granted) {
        if (required.has("work_permit")) {
          add({
            code: "WORK_PERMIT_REQUIRED",
            severity: "blocker",
            source: "contracts",
            message: "This competition requires a valid work permit and none is on file.",
          });
        } else if (pending) {
          add({
            code: "WORK_PERMIT_PENDING",
            severity: "warning",
            source: "contracts",
            message: "A work permit application is pending; confirm before matchday.",
          });
        }
      }
    }

    return {
      playerId,
      eligible: blockers.length === 0,
      blockers,
      warnings,
      unchecked,
      evaluatedAt: new Date().toISOString(),
    };
  }
}
