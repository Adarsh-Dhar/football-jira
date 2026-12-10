import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FamilySupportRow {
  id: string;
  club_id: string;
  player_id: string;
  support_type: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface FamilySupportListOptions {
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

export function toFamilySupport(row: FamilySupportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    supportType: row.support_type ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type FamilySupport = ReturnType<typeof toFamilySupport>;

export class FamilySupportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    supportType: string;
  }): Promise<FamilySupportRow> {
    const result = await this.db.query<FamilySupportRow>(
      `INSERT INTO welf_family_support
         (club_id, player_id, support_type)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.supportType,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create family-support record");
    }
    return row;
  }

  async findById(
    clubId: string,
    family_supportId: string,
  ): Promise<FamilySupportRow | null> {
    const result = await this.db.query<FamilySupportRow>(
      `SELECT * FROM welf_family_support
       WHERE club_id = $1 AND id = $2`,
      [clubId, family_supportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FamilySupportListOptions,
  ): Promise<{ rows: FamilySupportRow[]; total: number }> {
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
      this.db.query<FamilySupportRow>(
        `SELECT r.* FROM welf_family_support r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_family_support r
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
    family_supportId: string,
    fields: {
      playerId?: string;
      supportType?: string;
      status?: string;
    },
  ): Promise<FamilySupportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, family_supportId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.supportType !== undefined) {
      push("support_type", fields.supportType);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, family_supportId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FamilySupportRow>(
      `UPDATE welf_family_support
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
