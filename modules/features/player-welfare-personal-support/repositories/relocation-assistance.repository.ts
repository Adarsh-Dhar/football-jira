import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RelocationAssistanceRow {
  id: string;
  club_id: string;
  player_id: string;
  arrival_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RelocationAssistanceListOptions {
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

export function toRelocationAssistance(row: RelocationAssistanceRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    arrivalOn: row.arrival_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RelocationAssistance = ReturnType<typeof toRelocationAssistance>;

export class RelocationAssistanceRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    arrivalOn?: string;
  }): Promise<RelocationAssistanceRow> {
    const result = await this.db.query<RelocationAssistanceRow>(
      `INSERT INTO welf_relocation_assistance
         (club_id, player_id, arrival_on)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.arrivalOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create relocation-assistance record");
    }
    return row;
  }

  async findById(
    clubId: string,
    relocation_assistanceId: string,
  ): Promise<RelocationAssistanceRow | null> {
    const result = await this.db.query<RelocationAssistanceRow>(
      `SELECT * FROM welf_relocation_assistance
       WHERE club_id = $1 AND id = $2`,
      [clubId, relocation_assistanceId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RelocationAssistanceListOptions,
  ): Promise<{ rows: RelocationAssistanceRow[]; total: number }> {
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
      this.db.query<RelocationAssistanceRow>(
        `SELECT r.* FROM welf_relocation_assistance r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_relocation_assistance r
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
    relocation_assistanceId: string,
    fields: {
      playerId?: string;
      arrivalOn?: string;
      status?: string;
    },
  ): Promise<RelocationAssistanceRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, relocation_assistanceId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.arrivalOn !== undefined) {
      push("arrival_on", fields.arrivalOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, relocation_assistanceId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RelocationAssistanceRow>(
      `UPDATE welf_relocation_assistance
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
