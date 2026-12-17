import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadPlayerRepository,
  toSquadPlayer,
} from "../repositories/player.repository.ts";
import { playerNotFound } from "../errors/index.ts";
import { hasPermission } from "../../../shared/permissions/matcher.ts";

/** Postgres undefined_table - a module table that is not migrated. */
const UNDEFINED_TABLE = "42P01";
/** Postgres undefined_column - a migrated table missing a newer column. */
const UNDEFINED_COLUMN = "42703";

function isMissingSchemaObject(error: unknown): boolean {
  // DatabaseClient wraps driver errors in HttpError, so the Postgres
  // SQLSTATE only survives on the cause chain - walk it.
  let cur: unknown = error;
  while (cur !== null && typeof cur === "object") {
    const code = (cur as { code?: unknown }).code;
    if (code === UNDEFINED_TABLE || code === UNDEFINED_COLUMN) return true;
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}

interface ProfileSection {
  /** Response key the rows are grouped under. */
  key: string;
  /** Table queried; every section is scoped by club_id. */
  table: string;
  /**
   * Column that references the squad player. Defaults to
   * `player_id`; modules that link through their own column (e.g.
   * recruit_targets.squad_player_id) set it explicitly.
   */
  playerColumn?: string;
  /**
   * Permission required to see this section at all. This is the
   * ORIGINATING module's own read permission for the resource -
   * e.g. clinical detail sits behind "injury.restricted.injuries.read"
   * while availability sits behind "injury.availability.read" - so a
   * general "squad.players.read" grant can never pull confidential
   * medical, welfare, discipline or contact data through the
   * aggregated profile.
   */
  permission: string;
  /**
   * Explicit column allowlist. SELECT * is never used: only fields
   * approved for profile display are returned, so columns added to a
   * module table later cannot leak through this endpoint.
   */
  fields: readonly string[];
  limit: number;
  /**
   * Column used for the newest-first ordering. Defaults to
   * `created_at`; tables that audit with a domain timestamp instead
   * (e.g. attendance_records.recorded_at) set it explicitly so the
   * ORDER BY never references a missing column.
   */
  orderBy?: string;
}

/**
 * The Player 360 aggregation surface. One request fans out to every
 * module table that keys on the squad player's id, so the frontend
 * renders a complete profile without coordinating a growing list of
 * per-module calls. Each section is gated by the originating
 * module's read permission and projected through an explicit field
 * allowlist; sections the principal may not read are omitted
 * entirely (their keys are not present in the response, so their
 * existence is not leaked either). Sections whose module table has
 * not been migrated yet degrade to an empty list - a missing module
 * must never break the whole profile.
 *
 * Academy linkage: promotion consumers copy the academy player id
 * onto the first-team squad_players row (see
 * squad-player-coordination/events/consumer-helpers.ts), so for
 * promoted players the same id keys both namespaces and the
 * academy sections below join directly. For players who were never
 * in the academy those sections simply return empty.
 */
const PROFILE_SECTIONS: readonly ProfileSection[] = [
  // Squad & availability
  {
    key: "memberships",
    table: "squad_memberships",
    permission: "squad.memberships.read",
    fields: ["id", "squad_id", "joined_on", "status", "created_at", "updated_at"],
    limit: 10,
  },
  {
    key: "availability",
    table: "squad_availability",
    permission: "squad.availability.read",
    fields: [
      "id",
      "availability_status",
      "source_module",
      "effective_from",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 25,
  },
  {
    key: "emergencyContacts",
    table: "squad_emergency_contacts",
    permission: "squad.restricted.emergency-contacts.read",
    fields: [
      "id",
      "contact_name",
      "relationship",
      "phone",
      "created_at",
      "updated_at",
    ],
    limit: 5,
  },
  // Eligibility & selection
  {
    key: "suspensions",
    table: "elig_suspensions",
    permission: "elig.suspensions.read",
    fields: [
      "id",
      "competition",
      "competition_id",
      "reason",
      "matches_banned",
      "starts_on",
      "ends_on",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  {
    key: "selections",
    table: "squad_selections",
    permission: "squad.selections.read",
    fields: [
      "id",
      "fixture_id",
      "selection_type",
      "status",
      "eligibility_snapshot",
      "created_at",
      "updated_at",
    ],
    limit: 25,
  },
  {
    key: "matchdaySquads",
    table: "fixt_matchday_squads",
    permission: "fixt.restricted.matchday-squads.read",
    fields: [
      "id",
      "fixture_id",
      "role",
      "status",
      "classification",
      "approval_status",
      "reviewed_by",
      "reviewed_at",
      "created_at",
      "updated_at",
    ],
    limit: 25,
  },
  // Medical - clinical detail requires the module's restricted read;
  // availability is the non-restricted feed other departments use.
  {
    key: "injuries",
    table: "injury_injuries",
    permission: "injury.restricted.injuries.read",
    fields: [
      "id",
      "occurred_on",
      "location",
      "classification_ref",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  {
    key: "injuryClearances",
    table: "injury_clearances",
    permission: "injury.restricted.clearances.read",
    fields: ["id", "injury_id", "cleared_on", "status", "created_at", "updated_at"],
    limit: 10,
  },
  {
    key: "injuryAvailability",
    table: "injury_availability",
    permission: "injury.availability.read",
    fields: [
      "id",
      "availability_status",
      "effective_from",
      "expected_return_on",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  {
    key: "medicalAppointments",
    table: "medp_appointments",
    permission: "medp.restricted.appointments.read",
    fields: [
      "id",
      "appointment_type",
      "scheduled_at",
      "clinician_id",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  // Contracts, registration & mobility
  {
    key: "contracts",
    table: "ctr_contracts",
    permission: "ctr.restricted.contracts.read",
    fields: [
      "id",
      "title",
      "starts_on",
      "expires_on",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  {
    key: "registrations",
    table: "ctr_registrations",
    permission: "ctr.registrations.read",
    fields: [
      "id",
      "title",
      "competition",
      "competition_id",
      "due_on",
      "effective_from",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  {
    key: "workPermits",
    table: "ctr_work_permits",
    permission: "ctr.restricted.work-permits.read",
    fields: [
      "id",
      "title",
      "permit_type",
      "jurisdiction",
      "expires_on",
      "effective_from",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 5,
  },
  {
    key: "loans",
    table: "ctr_loans",
    permission: "ctr.restricted.loans.read",
    fields: [
      "id",
      "title",
      "other_club",
      "starts_on",
      "ends_on",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 5,
  },
  {
    key: "transfers",
    table: "ctr_transfers",
    permission: "ctr.restricted.transfers.read",
    fields: [
      "id",
      "title",
      "other_club",
      "direction",
      "window_id",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 5,
  },
  // Performance & training
  {
    key: "fitnessResults",
    table: "perf_fitness_results",
    permission: "perf.fitness-results.read",
    fields: ["id", "test_id", "result_value", "created_at", "updated_at"],
    limit: 10,
  },
  {
    key: "trainingLoads",
    table: "perf_training_loads",
    permission: "perf.training-loads.read",
    fields: [
      "id",
      "load_date",
      "load_value",
      "load_unit",
      "source_ref",
      "created_at",
      "updated_at",
    ],
    limit: 14,
  },
  {
    key: "matchSummaries",
    table: "perf_match_summaries",
    permission: "perf.match-summaries.read",
    fields: ["id", "fixture_id", "summary_ref", "created_at", "updated_at"],
    limit: 10,
  },
  {
    key: "performanceObjectives",
    table: "perf_objectives",
    permission: "perf.objectives.read",
    fields: ["id", "title", "review_on", "status", "created_at", "updated_at"],
    limit: 10,
  },
  {
    key: "trainingAttendance",
    table: "coach_attendance",
    permission: "coach.attendance.read",
    fields: ["id", "session_id", "status", "created_at", "updated_at"],
    limit: 20,
  },
  {
    key: "developmentObjectives",
    table: "coach_development_objectives",
    permission: "coach.development-objectives.read",
    fields: ["id", "objective", "review_on", "status", "created_at", "updated_at"],
    limit: 10,
  },
  // Welfare, relations & discipline - all restricted reads in their
  // owning modules; a squad read grant alone never unlocks them.
  {
    key: "welfareCheckIns",
    table: "welf_check_ins",
    permission: "welf.restricted.check-ins.read",
    fields: ["id", "scheduled_at", "status", "created_at", "updated_at"],
    limit: 10,
  },
  {
    key: "playerRelations",
    table: "rel_meetings",
    permission: "rel.restricted.meetings.read",
    fields: ["id", "meeting_type", "scheduled_at", "status", "created_at", "updated_at"],
    limit: 10,
  },
  {
    key: "disciplineIncidents",
    table: "disc_incidents",
    permission: "disc.restricted.incidents.read",
    fields: [
      "id",
      "category_id",
      "occurred_on",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  // Tactics
  {
    key: "tacticalRoles",
    table: "tact_player_roles",
    permission: "tact.player-roles.read",
    fields: ["id", "game_plan_id", "role", "created_at", "updated_at"],
    limit: 10,
  },
  // Academy & pathway - joined on the shared player id. Each
  // section sits behind the academy module's own read permission.
  {
    key: "academyIdentity",
    table: "academy_players",
    // academy_players has no player_id column: promoted players share
    // the squad player's id directly, so the join column is `id`.
    playerColumn: "id",
    permission: "academy.players.read",
    fields: [
      "id",
      "first_name",
      "last_name",
      "date_of_birth",
      "gender",
      "status",
      "joined_at",
      "created_at",
      "updated_at",
    ],
    limit: 1,
  },
  {
    key: "academyTeams",
    table: "team_players",
    permission: "academy.teams.read",
    fields: [
      "id",
      "team_id",
      "jersey_number",
      "role",
      "joined_at",
      "left_at",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  {
    key: "academyTransitions",
    table: "player_transitions",
    permission: "academy.pathways.read",
    fields: [
      "id",
      "pathway_id",
      "from_stage",
      "to_stage",
      "status",
      "effective_date",
      "approved_at",
      "created_at",
      "updated_at",
    ],
    limit: 15,
  },
  {
    key: "academyAssessments",
    table: "assessments",
    permission: "academy.assessments.read",
    fields: [
      "id",
      "template_id",
      "assessment_date",
      "overall_score",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
  {
    key: "academyDevelopment",
    table: "development_goals",
    permission: "academy.development.read",
    fields: [
      "id",
      "plan_id",
      "category",
      "title",
      "target_date",
      "status",
      "progress",
      "created_at",
      "updated_at",
    ],
    limit: 15,
  },
  {
    key: "academyAttendance",
    table: "attendance_records",
    permission: "academy.attendance.read",
    fields: ["id", "session_id", "status", "recorded_at", "updated_at"],
    limit: 20,
    // attendance_records has no created_at; recorded_at is its
    // event timestamp.
    orderBy: "recorded_at",
  },
  // Recruitment - linked through recruit_targets.squad_player_id,
  // populated when a signed target is converted into this player.
  {
    key: "recruitmentHistory",
    table: "recruit_targets",
    playerColumn: "squad_player_id",
    permission: "recruit.restricted.targets.read",
    fields: [
      "id",
      "title",
      "position",
      "current_club",
      "provider_ref",
      "status",
      "created_at",
      "updated_at",
    ],
    limit: 10,
  },
];

export class PlayerProfileService {
  constructor(private readonly db: SqlClient) {}

  private async section(
    clubId: string,
    playerId: string,
    spec: ProfileSection,
  ): Promise<Record<string, unknown>[]> {
    try {
      const playerColumn = spec.playerColumn ?? "player_id";
      const result = await this.db.query<Record<string, unknown>>(
        `SELECT ${spec.fields.join(", ")} FROM ${spec.table}
         WHERE club_id = $1 AND ${playerColumn} = $2
         ORDER BY ${spec.orderBy ?? "created_at"} DESC
         LIMIT $3`,
        [clubId, playerId, spec.limit],
      );
      return result.rows;
    } catch (error) {
      if (isMissingSchemaObject(error)) return [];
      throw error;
    }
  }

  /**
   * Full single-player profile. The player row itself is required -
   * a 404 here means the id is not a squad player of this club.
   *
   * `permissions` is the caller's permission set; sections whose
   * originating-module read permission is absent are skipped
   * entirely rather than returned with redacted fields.
   */
  async getProfile(
    clubId: string,
    playerId: string,
    permissions: readonly string[] = [],
  ) {
    const row = await new SquadPlayerRepository(this.db).findById(
      clubId,
      playerId,
    );
    if (!row) {
      throw playerNotFound(playerId);
    }

    const sections = await Promise.all(
      PROFILE_SECTIONS.filter((spec) =>
        hasPermission(permissions, spec.permission),
      ).map(async (spec) => [
        spec.key,
        await this.section(clubId, playerId, spec),
      ] as const),
    );

    return {
      player: toSquadPlayer(row),
      generatedAt: new Date().toISOString(),
      sections: Object.fromEntries(sections),
    };
  }
}

export async function getPlayerProfileService(): Promise<PlayerProfileService> {
  return new PlayerProfileService(await getDatabaseClient());
}
