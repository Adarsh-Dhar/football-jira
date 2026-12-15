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
//
// Not covered yet (no authoritative data source in this repo):
// competition registration and contract/work-permit status. The
// result lists them in `unchecked` so callers and UIs can say so
// instead of implying they were verified.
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

export interface MatchdayEligibilityChecker {
  evaluate(clubId: string, playerId: string): Promise<MatchdayEligibility>;
}

const UNCHECKED = [
  "competition_registration",
  "contract_and_work_permit",
] as const;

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

export class DbMatchdayEligibilityChecker
  implements MatchdayEligibilityChecker
{
  constructor(private readonly db: SqlClient) {}

  async evaluate(
    clubId: string,
    playerId: string,
  ): Promise<MatchdayEligibility> {
    const blockers: EligibilityReason[] = [];
    const warnings: EligibilityReason[] = [];
    const add = (reason: EligibilityReason) =>
      (reason.severity === "blocker" ? blockers : warnings).push(reason);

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

    return {
      playerId,
      eligible: blockers.length === 0,
      blockers,
      warnings,
      unchecked: [...UNCHECKED],
      evaluatedAt: new Date().toISOString(),
    };
  }
}
