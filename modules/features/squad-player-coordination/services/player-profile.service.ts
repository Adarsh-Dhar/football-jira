import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadPlayerRepository,
  toSquadPlayer,
} from "../repositories/player.repository.ts";
import { playerNotFound } from "../errors/index.ts";

/** Postgres undefined_table - a module table that is not migrated. */
const UNDEFINED_TABLE = "42P01";

function isUndefinedTable(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === UNDEFINED_TABLE;
}

interface ProfileSection {
  /** Response key the rows are grouped under. */
  key: string;
  /** Table queried; every section is scoped by club_id + player_id. */
  table: string;
  limit: number;
}

/**
 * The Player 360 aggregation surface. One request fans out to every
 * module table that keys on the squad player's id, so the frontend
 * renders a complete profile without coordinating a growing list of
 * per-module calls. Sections whose module table has not been
 * migrated yet degrade to an empty list - a missing module must
 * never break the whole profile.
 *
 * NOTE: academy-youth-development keeps its own player namespace
 * (academy_players.id is not squad_players.id), so academy
 * progression is intentionally absent until a cross-reference
 * exists.
 */
const PROFILE_SECTIONS: readonly ProfileSection[] = [
  // Squad & availability
  { key: "memberships", table: "squad_memberships", limit: 10 },
  { key: "availability", table: "squad_availability", limit: 25 },
  { key: "emergencyContacts", table: "squad_emergency_contacts", limit: 5 },
  // Eligibility & selection
  { key: "suspensions", table: "elig_suspensions", limit: 10 },
  { key: "selections", table: "squad_selections", limit: 25 },
  { key: "matchdaySquads", table: "fixt_matchday_squads", limit: 25 },
  // Medical
  { key: "injuries", table: "injury_injuries", limit: 10 },
  { key: "injuryClearances", table: "injury_clearances", limit: 10 },
  { key: "injuryAvailability", table: "injury_availability", limit: 10 },
  { key: "medicalAppointments", table: "medp_appointments", limit: 10 },
  // Contracts, registration & mobility
  { key: "contracts", table: "ctr_contracts", limit: 10 },
  { key: "registrations", table: "ctr_registrations", limit: 10 },
  { key: "workPermits", table: "ctr_work_permits", limit: 5 },
  { key: "loans", table: "ctr_loans", limit: 5 },
  { key: "transfers", table: "ctr_transfers", limit: 5 },
  // Performance & training
  { key: "fitnessResults", table: "perf_fitness_results", limit: 10 },
  { key: "trainingLoads", table: "perf_training_loads", limit: 14 },
  { key: "matchSummaries", table: "perf_match_summaries", limit: 10 },
  { key: "performanceObjectives", table: "perf_objectives", limit: 10 },
  { key: "trainingAttendance", table: "coach_attendance", limit: 20 },
  { key: "developmentObjectives", table: "coach_development_objectives", limit: 10 },
  // Welfare, relations & discipline
  { key: "welfareCheckIns", table: "welf_check_ins", limit: 10 },
  { key: "playerRelations", table: "rel_meetings", limit: 10 },
  { key: "disciplineIncidents", table: "disc_incidents", limit: 10 },
  // Tactics
  { key: "tacticalRoles", table: "tact_player_roles", limit: 10 },
];

export class PlayerProfileService {
  constructor(private readonly db: SqlClient) {}

  private async section(
    clubId: string,
    playerId: string,
    spec: ProfileSection,
  ): Promise<Record<string, unknown>[]> {
    try {
      const result = await this.db.query<Record<string, unknown>>(
        `SELECT * FROM ${spec.table}
         WHERE club_id = $1 AND player_id = $2
         ORDER BY created_at DESC
         LIMIT $3`,
        [clubId, playerId, spec.limit],
      );
      return result.rows;
    } catch (error) {
      if (isUndefinedTable(error)) return [];
      throw error;
    }
  }

  /**
   * Full single-player profile. The player row itself is required -
   * a 404 here means the id is not a squad player of this club.
   */
  async getProfile(clubId: string, playerId: string) {
    const row = await new SquadPlayerRepository(this.db).findById(
      clubId,
      playerId,
    );
    if (!row) {
      throw playerNotFound(playerId);
    }

    const sections = await Promise.all(
      PROFILE_SECTIONS.map(async (spec) => [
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
