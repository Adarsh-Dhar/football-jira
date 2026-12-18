import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CheckInsRow {
  id: string;
  club_id: string;
  player_id: string;
  scheduled_at: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface CheckInsListOptions {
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

export function toCheckIns(row: CheckInsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: row.player_name ?? undefined,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CheckIns = ReturnType<typeof toCheckIns>;

export class CheckInsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    scheduledAt: string;
  }): Promise<CheckInsRow> {
    const result = await this.db.query<CheckInsRow>(
      `INSERT INTO welf_check_ins
         (club_id, player_id, scheduled_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.scheduledAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create check-ins record");
    }
    return row;
  }

  async findById(
    clubId: string,
    check_insId: string,
  ): Promise<CheckInsRow | null> {
    const result = await this.db.query<CheckInsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM welf_check_ins r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, check_insId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CheckInsListOptions,
  ): Promise<{ rows: CheckInsRow[]; total: number }> {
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
      this.db.query<CheckInsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM welf_check_ins r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_check_ins r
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
    check_insId: string,
    fields: {
      playerId?: string;
      scheduledAt?: string;
      status?: string;
    },
  ): Promise<CheckInsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, check_insId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, check_insId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CheckInsRow>(
      `UPDATE welf_check_ins
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
