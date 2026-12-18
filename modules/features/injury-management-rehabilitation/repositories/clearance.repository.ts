import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedInjuryName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface ClearanceRow {
  id: string;
  club_id: string;
  injury_id: string;
  player_id: string;
  cleared_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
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

export function toClearance(row: ClearanceRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    injuryId: row.injury_id,
    playerId: row.player_id,
    clearedOn: isoDate(row.cleared_on),
    status: row.status,
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Clearance = ReturnType<typeof toClearance>;

export interface ClearanceListOptions {
    status?: string;
    injuryId?: string;
    page: number;
    limit: number;
}

export class ClearanceRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    injuryId: string;
    playerId: string;
    clearedOn?: string | Date | null;
  }): Promise<ClearanceRow> {
    const result = await this.db.query<ClearanceRow>(
      `INSERT INTO injury_clearances
         (club_id, injury_id, player_id, cleared_on)
       VALUES ($1, $2, $3, $4::date)
       RETURNING *`,
      [
input.clubId,
      input.injuryId,
      input.playerId,
      input.clearedOn
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create clearance");
    }
    return row;
  }

  async findById(
    clubId: string,
    clearanceId: string,
  ): Promise<ClearanceRow | null> {
    const result = await this.db.query<ClearanceRow>(
      `SELECT x.*, p.full_name AS player_name FROM injury_clearances x
       LEFT JOIN squad_players p
           ON p.club_id = x.club_id AND p.id = x.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, clearanceId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ClearanceListOptions,
  ): Promise<{ rows: ClearanceRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.injuryId) {
      params.push(options.injuryId);
      conditions.push(`x.injury_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ClearanceRow>(
        `SELECT x.*, p.full_name AS player_name FROM injury_clearances x
         LEFT JOIN squad_players p
           ON p.club_id = x.club_id AND p.id = x.player_id
         WHERE ${where}
         ORDER BY x.created_at DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_clearances x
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
    clearanceId: string,
    fields: {
    injuryId?: string | null;
    playerId?: string | null;
    clearedOn?: string | Date | null;
    status?: string | null;
    },
  ): Promise<ClearanceRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, clearanceId];

    if (fields.injuryId !== undefined) {
      params.push(fields.injuryId);
      sets.push(`injury_id = $${params.length}`);
    }
    if (fields.playerId !== undefined) {
      params.push(fields.playerId);
      sets.push(`player_id = $${params.length}`);
    }
    if (fields.clearedOn !== undefined) {
      params.push(fields.clearedOn);
      sets.push(`cleared_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, clearanceId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ClearanceRow>(
      `UPDATE injury_clearances
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
