import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface LeadershipGroupRow {
  id: string;
  club_id: string;
  player_id: string;
  leadership_role: string;
  from_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface LeadershipGroupListOptions {
  status?: string;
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

export function toLeadershipGroup(row: LeadershipGroupRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    leadershipRole: row.leadership_role ?? undefined,
    fromOn: row.from_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type LeadershipGroup = ReturnType<typeof toLeadershipGroup>;

export class LeadershipGroupRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    leadershipRole: string;
    fromOn?: string;
  }): Promise<LeadershipGroupRow> {
    const result = await this.db.query<LeadershipGroupRow>(
      `INSERT INTO rel_leadership_group
         (club_id, player_id, leadership_role, from_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.leadershipRole,
        input.fromOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create leadership-group record");
    }
    return row;
  }

  async findById(
    clubId: string,
    leadership_groupId: string,
  ): Promise<LeadershipGroupRow | null> {
    const result = await this.db.query<LeadershipGroupRow>(
      `SELECT * FROM rel_leadership_group
       WHERE club_id = $1 AND id = $2`,
      [clubId, leadership_groupId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: LeadershipGroupListOptions,
  ): Promise<{ rows: LeadershipGroupRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<LeadershipGroupRow>(
        `SELECT r.* FROM rel_leadership_group r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_leadership_group r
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
    leadership_groupId: string,
    fields: {
      playerId?: string;
      leadershipRole?: string;
      fromOn?: string;
      status?: string;
    },
  ): Promise<LeadershipGroupRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, leadership_groupId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.leadershipRole !== undefined) {
      push("leadership_role", fields.leadershipRole);
    }
    if (fields.fromOn !== undefined) {
      push("from_on", fields.fromOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, leadership_groupId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<LeadershipGroupRow>(
      `UPDATE rel_leadership_group
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
