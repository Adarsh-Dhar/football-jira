import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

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

export interface CoachTeamAssignmentRow {
  id: string;
  club_id: string;
  coach_id: string;
  team_id: string;
  role: string;
  started_at: string | Date;
  ended_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TeamListOptions {
  ageGroup?: string;
  category?: string;
  season?: string;
  status?: string;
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

export function toTeam(row: AcademyTeamRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    ageGroup: row.age_group,
    category: row.category,
    season: row.season,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Team = ReturnType<typeof toTeam>;

export function toTeamPlayer(row: TeamPlayerRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    teamId: row.team_id,
    playerId: row.player_id,
    jerseyNumber: row.jersey_number ?? undefined,
    role: row.role,
    joinedAt: iso(row.joined_at),
    leftAt: iso(row.left_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function toCoachAssignment(row: CoachTeamAssignmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    coachId: row.coach_id,
    teamId: row.team_id,
    role: row.role,
    startedAt: isoDate(row.started_at),
    endedAt: isoDate(row.ended_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export class TeamRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    ageGroup: string;
    category: string;
    season: string;
  }): Promise<AcademyTeamRow> {
    const result = await this.db.query<AcademyTeamRow>(
      `INSERT INTO academy_teams
         (club_id, name, age_group, category, season)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.ageGroup,
        input.category,
        input.season,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create team");
    }
    return row;
  }

  async findById(
    clubId: string,
    teamId: string,
  ): Promise<AcademyTeamRow | null> {
    const result = await this.db.query<AcademyTeamRow>(
      `SELECT * FROM academy_teams
       WHERE club_id = $1 AND id = $2`,
      [clubId, teamId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TeamListOptions,
  ): Promise<{ rows: AcademyTeamRow[]; total: number }> {
    const conditions = ["t.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.ageGroup) {
      add("t.age_group = ?", options.ageGroup);
    }
    if (options.category) {
      add("t.category = ?", options.category);
    }
    if (options.season) {
      add("t.season = ?", options.season);
    }
    if (options.status) {
      add("t.status = ?", options.status);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `t.name ILIKE $${params.length}`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AcademyTeamRow>(
        `SELECT t.* FROM academy_teams t
         WHERE ${where}
         ORDER BY t.season DESC, t.age_group, t.name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM academy_teams t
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
    teamId: string,
    fields: {
      name?: string;
      ageGroup?: string;
      category?: string;
      season?: string;
      status?: string;
    },
  ): Promise<AcademyTeamRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, teamId];

    const columns: Record<string, string> = {
      name: "name",
      ageGroup: "age_group",
      category: "category",
      season: "season",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, teamId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AcademyTeamRow>(
      `UPDATE academy_teams
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async assignPlayer(input: {
    clubId: string;
    teamId: string;
    playerId: string;
    jerseyNumber?: number;
  }): Promise<TeamPlayerRow> {
    const result = await this.db.query<TeamPlayerRow>(
      `INSERT INTO team_players
         (club_id, team_id, player_id, jersey_number, role)
       VALUES ($1, $2, $3, $4, 'player')
       ON CONFLICT (team_id, player_id)
       DO UPDATE SET
         left_at = NULL,
         jersey_number = COALESCE(EXCLUDED.jersey_number, team_players.jersey_number),
         updated_at = now()
       RETURNING *`,
      [
        input.clubId,
        input.teamId,
        input.playerId,
        input.jerseyNumber ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to assign player to team");
    }
    return row;
  }

  async removePlayer(
    clubId: string,
    teamId: string,
    playerId: string,
  ): Promise<boolean> {
    const result = await this.db.query(
      `UPDATE team_players
       SET left_at = now(), updated_at = now()
       WHERE club_id = $1 AND team_id = $2 AND player_id = $3
         AND left_at IS NULL`,
      [clubId, teamId, playerId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getRoster(
    clubId: string,
    teamId: string,
  ): Promise<
    {
      membership: TeamPlayerRow;
      player: {
        id: string;
        firstName: string;
        lastName: string;
        dateOfBirth: string | Date;
        status: string;
      };
    }[]
  > {
    const result = await this.db.query<
      TeamPlayerRow & {
        player_first_name: string;
        player_last_name: string;
        player_date_of_birth: string | Date;
        player_status: string;
      }
    >(
      `SELECT tp.*, p.first_name AS player_first_name,
              p.last_name AS player_last_name,
              p.date_of_birth AS player_date_of_birth,
              p.status AS player_status
       FROM team_players tp
       JOIN academy_players p
         ON p.id = tp.player_id AND p.club_id = tp.club_id
       WHERE tp.club_id = $1 AND tp.team_id = $2
         AND tp.left_at IS NULL
       ORDER BY p.last_name, p.first_name`,
      [clubId, teamId],
    );

    return result.rows.map((row) => ({
      membership: {
        id: row.id,
        club_id: row.club_id,
        team_id: row.team_id,
        player_id: row.player_id,
        jersey_number: row.jersey_number,
        role: row.role,
        joined_at: row.joined_at,
        left_at: row.left_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
      player: {
        id: row.player_id,
        firstName: row.player_first_name,
        lastName: row.player_last_name,
        dateOfBirth: row.player_date_of_birth,
        status: row.player_status,
      },
    }));
  }

  async getMembershipHistory(
    clubId: string,
    teamId: string,
  ): Promise<TeamPlayerRow[]> {
    const result = await this.db.query<TeamPlayerRow>(
      `SELECT * FROM team_players
       WHERE club_id = $1 AND team_id = $2
       ORDER BY joined_at DESC`,
      [clubId, teamId],
    );
    return result.rows;
  }

  async assignCoach(input: {
    clubId: string;
    coachId: string;
    teamId: string;
    role: string;
    startedAt: string;
  }): Promise<CoachTeamAssignmentRow> {
    // End any currently-open assignment for this coach+team.
    await this.db.query(
      `UPDATE coach_team_assignments
       SET ended_at = $4::date - 1, updated_at = now()
       WHERE club_id = $1 AND coach_id = $2 AND team_id = $3
         AND ended_at IS NULL AND started_at < $4::date`,
      [
        input.clubId,
        input.coachId,
        input.teamId,
        input.startedAt,
      ],
    );

    const result = await this.db.query<CoachTeamAssignmentRow>(
      `INSERT INTO coach_team_assignments
         (club_id, coach_id, team_id, role, started_at)
       VALUES ($1, $2, $3, $4, $5::date)
       RETURNING *`,
      [
        input.clubId,
        input.coachId,
        input.teamId,
        input.role,
        input.startedAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to assign coach to team");
    }
    return row;
  }

  async removeCoach(
    clubId: string,
    teamId: string,
    coachId: string,
    endedAt: string,
  ): Promise<boolean> {
    const result = await this.db.query(
      `UPDATE coach_team_assignments
       SET ended_at = $4::date, updated_at = now()
       WHERE club_id = $1 AND team_id = $2 AND coach_id = $3
         AND ended_at IS NULL`,
      [clubId, teamId, coachId, endedAt],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getCoaches(
    clubId: string,
    teamId: string,
  ): Promise<
    {
      assignment: CoachTeamAssignmentRow;
      coach: {
        id: string;
        firstName: string;
        lastName: string;
        email: string | null;
        status: string;
      };
    }[]
  > {
    const result = await this.db.query<
      CoachTeamAssignmentRow & {
        coach_first_name: string;
        coach_last_name: string;
        coach_email: string | null;
        coach_status: string;
      }
    >(
      `SELECT cta.*, c.first_name AS coach_first_name,
              c.last_name AS coach_last_name,
              c.email AS coach_email,
              c.status AS coach_status
       FROM coach_team_assignments cta
       JOIN academy_coaches c
         ON c.id = cta.coach_id AND c.club_id = cta.club_id
       WHERE cta.club_id = $1 AND cta.team_id = $2
         AND cta.ended_at IS NULL
       ORDER BY cta.role, c.last_name`,
      [clubId, teamId],
    );

    return result.rows.map((row) => ({
      assignment: {
        id: row.id,
        club_id: row.club_id,
        coach_id: row.coach_id,
        team_id: row.team_id,
        role: row.role,
        started_at: row.started_at,
        ended_at: row.ended_at,
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
      coach: {
        id: row.coach_id,
        firstName: row.coach_first_name,
        lastName: row.coach_last_name,
        email: row.coach_email,
        status: row.coach_status,
      },
    }));
  }
}
