import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface TrainingSessionRow {
  id: string;
  club_id: string;
  team_id: string | null;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string | Date;
  ends_at: string | Date;
  status: string;
  cancelled_at: string | Date | null;
  cancellation_reason: string | null;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SessionParticipantRow {
  id: string;
  club_id: string;
  session_id: string;
  player_id: string;
  invited_by: string | null;
  created_at: string | Date;
}

export interface SessionCoachRow {
  id: string;
  club_id: string;
  session_id: string;
  coach_id: string;
  role: string;
  created_at: string | Date;
}

export interface SessionListOptions {
  teamId?: string;
  status?: string;
  from?: string;
  to?: string;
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

export function toSession(row: TrainingSessionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    teamId: row.team_id ?? undefined,
    title: row.title,
    description: row.description ?? undefined,
    location: row.location ?? undefined,
    startsAt: iso(row.starts_at),
    endsAt: iso(row.ends_at),
    status: row.status,
    cancelledAt: iso(row.cancelled_at) ?? undefined,
    cancellationReason: row.cancellation_reason ?? undefined,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingSession = ReturnType<typeof toSession>;

export class TrainingSessionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    teamId?: string;
    title: string;
    description?: string;
    location?: string;
    startsAt: string;
    endsAt: string;
    createdBy?: string;
  }): Promise<TrainingSessionRow> {
    const result = await this.db.query<TrainingSessionRow>(
      `INSERT INTO training_sessions
         (club_id, team_id, title, description, location,
          starts_at, ends_at, created_by)
       VALUES ($1, $2, $3, $4, $5, $6::timestamptz, $7::timestamptz, $8)
       RETURNING *`,
      [
        input.clubId,
        input.teamId ?? null,
        input.title,
        input.description ?? null,
        input.location ?? null,
        input.startsAt,
        input.endsAt,
        input.createdBy ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create training session");
    }
    return row;
  }

  async findById(
    clubId: string,
    sessionId: string,
  ): Promise<TrainingSessionRow | null> {
    const result = await this.db.query<TrainingSessionRow>(
      `SELECT * FROM training_sessions
       WHERE club_id = $1 AND id = $2`,
      [clubId, sessionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SessionListOptions,
  ): Promise<{ rows: TrainingSessionRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.teamId) {
      add("s.team_id = ?", options.teamId);
    }
    if (options.status) {
      add("s.status = ?", options.status);
    }
    if (options.from) {
      add("s.starts_at >= ?::timestamptz", options.from);
    }
    if (options.to) {
      add("s.starts_at <= ?::timestamptz", `${options.to}T23:59:59Z`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrainingSessionRow>(
        `SELECT s.* FROM training_sessions s
         WHERE ${where}
         ORDER BY s.starts_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM training_sessions s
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
    sessionId: string,
    fields: {
      teamId?: string | null;
      title?: string;
      description?: string | null;
      location?: string | null;
      startsAt?: string;
      endsAt?: string;
      status?: string;
    },
  ): Promise<TrainingSessionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, sessionId];

    const columns: Record<string, string> = {
      teamId: "team_id",
      title: "title",
      description: "description",
      location: "location",
      startsAt: "starts_at",
      endsAt: "ends_at",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "starts_at" || column === "ends_at"
            ? `${column} = $${params.length}::timestamptz`
            : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, sessionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TrainingSessionRow>(
      `UPDATE training_sessions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async cancel(
    clubId: string,
    sessionId: string,
    reason?: string,
  ): Promise<TrainingSessionRow | null> {
    const result = await this.db.query<TrainingSessionRow>(
      `UPDATE training_sessions
       SET status = 'cancelled',
           cancelled_at = now(),
           cancellation_reason = $3,
           updated_at = now()
       WHERE club_id = $1 AND id = $2
         AND status IN ('scheduled', 'postponed')
       RETURNING *`,
      [clubId, sessionId, reason ?? null],
    );
    return result.rows[0] ?? null;
  }

  async complete(
    clubId: string,
    sessionId: string,
  ): Promise<TrainingSessionRow | null> {
    const result = await this.db.query<TrainingSessionRow>(
      `UPDATE training_sessions
       SET status = 'completed', updated_at = now()
       WHERE club_id = $1 AND id = $2
         AND status IN ('scheduled', 'postponed')
       RETURNING *`,
      [clubId, sessionId],
    );
    return result.rows[0] ?? null;
  }

  async findConflictingSession(input: {
    clubId: string;
    teamId?: string;
    startsAt: string;
    endsAt: string;
    excludeId?: string;
  }): Promise<TrainingSessionRow | null> {
    const params: unknown[] = [
      input.clubId,
      input.startsAt,
      input.endsAt,
    ];
    let teamClause = "";
    if (input.teamId) {
      params.push(input.teamId);
      teamClause = `AND team_id = $${params.length}`;
    }
    if (input.excludeId) {
      params.push(input.excludeId);
    }
    const excludeClause = input.excludeId
      ? `AND id <> $${params.length}`
      : "";

    const result = await this.db.query<TrainingSessionRow>(
      `SELECT * FROM training_sessions
       WHERE club_id = $1
         AND status <> 'cancelled'
         ${teamClause}
         AND starts_at < $3::timestamptz
         AND ends_at > $2::timestamptz
         ${excludeClause}
       LIMIT 1`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addParticipants(input: {
    clubId: string;
    sessionId: string;
    playerIds: string[];
    invitedBy?: string;
  }): Promise<number> {
    let count = 0;
    for (const playerId of input.playerIds) {
      const result = await this.db.query(
        `INSERT INTO session_participants
           (club_id, session_id, player_id, invited_by)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (session_id, player_id) DO NOTHING`,
        [
          input.clubId,
          input.sessionId,
          playerId,
          input.invitedBy ?? null,
        ],
      );
      count += result.rowCount ?? 0;
    }
    return count;
  }

  async getParticipants(
    clubId: string,
    sessionId: string,
  ): Promise<
    {
      participant: SessionParticipantRow;
      player: {
        id: string;
        firstName: string;
        lastName: string;
        status: string;
      };
    }[]
  > {
    const result = await this.db.query<
      SessionParticipantRow & {
        player_first_name: string;
        player_last_name: string;
        player_status: string;
      }
    >(
      `SELECT sp.*, p.first_name AS player_first_name,
              p.last_name AS player_last_name,
              p.status AS player_status
       FROM session_participants sp
       JOIN academy_players p
         ON p.id = sp.player_id AND p.club_id = sp.club_id
       WHERE sp.club_id = $1 AND sp.session_id = $2
       ORDER BY p.last_name, p.first_name`,
      [clubId, sessionId],
    );

    return result.rows.map((row) => ({
      participant: {
        id: row.id,
        club_id: row.club_id,
        session_id: row.session_id,
        player_id: row.player_id,
        invited_by: row.invited_by,
        created_at: row.created_at,
      },
      player: {
        id: row.player_id,
        firstName: row.player_first_name,
        lastName: row.player_last_name,
        status: row.player_status,
      },
    }));
  }

  async setCoaches(input: {
    clubId: string;
    sessionId: string;
    coachIds: string[];
  }): Promise<void> {
    await this.db.query(
      `DELETE FROM session_coaches
       WHERE club_id = $1 AND session_id = $2`,
      [input.clubId, input.sessionId],
    );
    for (const coachId of input.coachIds) {
      await this.db.query(
        `INSERT INTO session_coaches
           (club_id, session_id, coach_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (session_id, coach_id) DO NOTHING`,
        [input.clubId, input.sessionId, coachId],
      );
    }
  }

  async getCoaches(
    clubId: string,
    sessionId: string,
  ): Promise<
    {
      id: string;
      coachId: string;
      role: string;
      coach: {
        id: string;
        firstName: string;
        lastName: string;
      };
    }[]
  > {
    const result = await this.db.query<
      SessionCoachRow & {
        coach_first_name: string;
        coach_last_name: string;
      }
    >(
      `SELECT sc.*, c.first_name AS coach_first_name,
              c.last_name AS coach_last_name
       FROM session_coaches sc
       JOIN academy_coaches c
         ON c.id = sc.coach_id AND c.club_id = sc.club_id
       WHERE sc.club_id = $1 AND sc.session_id = $2
       ORDER BY c.last_name`,
      [clubId, sessionId],
    );

    return result.rows.map((row) => ({
      id: row.id,
      coachId: row.coach_id,
      role: row.role,
      coach: {
        id: row.coach_id,
        firstName: row.coach_first_name,
        lastName: row.coach_last_name,
      },
    }));
  }
}
