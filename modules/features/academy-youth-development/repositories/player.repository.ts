import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

/**
 * Row shapes mirror the academy_players / team_players /
 * academy_teams / player_transitions / development_* tables.
 * Dates arrive as Date or string depending on the driver;
 * mappers normalise them to ISO strings.
 */
export interface PlayerRow {
  id: string;
  club_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | Date;
  gender: string | null;
  status: string;
  joined_at: string | Date;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TeamPlayerRow {
  id: string;
  club_id: string;
  team_id: string;
  player_id: string;
  jersey_number: number | null;
  role: string;
  joined_at: string | Date;
  left_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AcademyTeamRow {
  id: string;
  club_id: string;
  name: string;
  age_group: string;
  category: string;
  season: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PlayerTransitionRow {
  id: string;
  club_id: string;
  player_id: string;
  pathway_id: string | null;
  from_stage: string;
  to_stage: string;
  status: string;
  rationale: string | null;
  recommended_by: string | null;
  approved_by: string | null;
  approved_at: string | Date | null;
  effective_date: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DevelopmentPlanRow {
  id: string;
  club_id: string;
  player_id: string;
  coach_id: string | null;
  title: string;
  period_start: string | Date;
  period_end: string | Date;
  status: string;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DevelopmentGoalRow {
  id: string;
  club_id: string;
  plan_id: string;
  player_id: string;
  category: string;
  title: string;
  description: string | null;
  target_date: string | Date | null;
  status: string;
  progress: number;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PlayerListOptions {
  teamId?: string;
  status?: string;
  /** Inclusive date-of-birth bounds for age-group filtering. */
  dateOfBirthFrom?: string;
  dateOfBirthTo?: string;
  /** Restrict to players linked to this guardian. */
  guardianId?: string;
  /** Restrict to players on any of these teams (coach scoping). */
  teamIds?: string[];
  search?: string;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toPlayer(row: PlayerRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    firstName: row.first_name,
    lastName: row.last_name,
    fullName: `${row.first_name} ${row.last_name}`,
    dateOfBirth: isoDate(row.date_of_birth),
    gender: row.gender ?? undefined,
    status: row.status,
    joinedAt: iso(row.joined_at),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Player = ReturnType<typeof toPlayer>;

export class PlayerRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender?: string;
    status: string;
  }): Promise<PlayerRow> {
    const result = await this.db.query<PlayerRow>(
      `INSERT INTO academy_players
         (club_id, first_name, last_name, date_of_birth, gender, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.firstName,
        input.lastName,
        input.dateOfBirth,
        input.gender ?? null,
        input.status,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create player");
    }
    return row;
  }

  async findById(
    clubId: string,
    playerId: string,
  ): Promise<PlayerRow | null> {
    const result = await this.db.query<PlayerRow>(
      `SELECT * FROM academy_players
       WHERE club_id = $1 AND id = $2`,
      [clubId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: PlayerListOptions,
  ): Promise<{ rows: PlayerRow[]; total: number }> {
    const conditions = ["p.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("p.status = ?", options.status);
    }
    if (options.dateOfBirthFrom) {
      add("p.date_of_birth >= ?", options.dateOfBirthFrom);
    }
    if (options.dateOfBirthTo) {
      add("p.date_of_birth <= ?", options.dateOfBirthTo);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `(p.first_name ILIKE $${params.length} OR p.last_name ILIKE $${params.length})`,
      );
    }
    if (options.guardianId) {
      params.push(options.guardianId);
      conditions.push(
        `EXISTS (
           SELECT 1 FROM player_guardians pg
           WHERE pg.player_id = p.id
             AND pg.guardian_id = $${params.length}
             AND pg.active
         )`,
      );
    }
    if (options.teamIds && options.teamIds.length > 0) {
      params.push(options.teamIds);
      conditions.push(
        `EXISTS (
           SELECT 1 FROM team_players tp
           WHERE tp.player_id = p.id
             AND tp.club_id = $1
             AND tp.left_at IS NULL
             AND tp.team_id = ANY($${params.length}::uuid[])
         )`,
      );
    } else if (options.teamId) {
      add(
        `EXISTS (
           SELECT 1 FROM team_players tp
           WHERE tp.player_id = p.id
             AND tp.club_id = $1
             AND tp.left_at IS NULL
             AND tp.team_id = ?
         )`,
        options.teamId,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<PlayerRow>(
        `SELECT p.* FROM academy_players p
         WHERE ${where}
         ORDER BY p.last_name, p.first_name, p.id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM academy_players p
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    playerId: string,
    fields: {
      firstName?: string;
      lastName?: string;
      dateOfBirth?: string;
      gender?: string | null;
    },
  ): Promise<PlayerRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, playerId];

    const columns: Record<string, string> = {
      firstName: "first_name",
      lastName: "last_name",
      dateOfBirth: "date_of_birth",
      gender: "gender",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, playerId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<PlayerRow>(
      `UPDATE academy_players
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async updateStatus(
    clubId: string,
    playerId: string,
    status: string,
  ): Promise<PlayerRow | null> {
    const result = await this.db.query<PlayerRow>(
      `UPDATE academy_players
       SET status = $3, updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [clubId, playerId, status],
    );
    return result.rows[0] ?? null;
  }

  async assignToTeam(input: {
    clubId: string;
    teamId: string;
    playerId: string;
    jerseyNumber?: number;
  }): Promise<void> {
    await this.db.query(
      `INSERT INTO team_players
         (club_id, team_id, player_id, jersey_number, role)
       VALUES ($1, $2, $3, $4, 'player')
       ON CONFLICT (team_id, player_id)
       DO UPDATE SET left_at = NULL, updated_at = now()`,
      [
        input.clubId,
        input.teamId,
        input.playerId,
        input.jerseyNumber ?? null,
      ],
    );
  }

  async getPlayerTeams(
    clubId: string,
    playerId: string,
  ): Promise<{ team: AcademyTeamRow; membership: TeamPlayerRow }[]> {
    const result = await this.db.query<
      AcademyTeamRow & {
        membership_id: string;
        membership_jersey_number: number | null;
        membership_role: string;
        membership_joined_at: string | Date;
      }
    >(
      `SELECT t.*, tp.id AS membership_id,
              tp.jersey_number AS membership_jersey_number,
              tp.role AS membership_role,
              tp.joined_at AS membership_joined_at
       FROM team_players tp
       JOIN academy_teams t
         ON t.id = tp.team_id AND t.club_id = tp.club_id
       WHERE tp.club_id = $1
         AND tp.player_id = $2
         AND tp.left_at IS NULL
       ORDER BY t.season DESC, t.age_group`,
      [clubId, playerId],
    );

    return result.rows.map((row) => ({
      team: {
        id: row.id,
        club_id: row.club_id,
        name: row.name,
        age_group: row.age_group,
        category: row.category,
        season: row.season,
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
      membership: {
        id: row.membership_id,
        club_id: row.club_id,
        team_id: row.id,
        player_id: playerId,
        jersey_number: row.membership_jersey_number,
        role: row.membership_role,
        joined_at: row.membership_joined_at,
        left_at: null,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
    }));
  }

  async getPlayerTransitions(
    clubId: string,
    playerId: string,
  ): Promise<PlayerTransitionRow[]> {
    const result = await this.db.query<PlayerTransitionRow>(
      `SELECT * FROM player_transitions
       WHERE club_id = $1 AND player_id = $2
       ORDER BY created_at DESC`,
      [clubId, playerId],
    );
    return result.rows;
  }

  async getPlayerDevelopment(
    clubId: string,
    playerId: string,
  ): Promise<{
    plans: DevelopmentPlanRow[];
    goals: DevelopmentGoalRow[];
  }> {
    const [plans, goals] = await Promise.all([
      this.db.query<DevelopmentPlanRow>(
        `SELECT * FROM development_plans
         WHERE club_id = $1 AND player_id = $2
         ORDER BY period_start DESC`,
        [clubId, playerId],
      ),
      this.db.query<DevelopmentGoalRow>(
        `SELECT * FROM development_goals
         WHERE club_id = $1 AND player_id = $2
         ORDER BY created_at DESC`,
        [clubId, playerId],
      ),
    ]);

    return { plans: plans.rows, goals: goals.rows };
  }
}
