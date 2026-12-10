import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ExemptionsRow {
  id: string;
  club_id: string;
  player_id: string | null;
  sanction_id: string | null;
  reason: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ExemptionsListOptions {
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

export function toExemptions(row: ExemptionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    sanctionId: row.sanction_id ?? undefined,
    reason: row.reason ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Exemptions = ReturnType<typeof toExemptions>;

export class ExemptionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId?: string;
    sanctionId?: string;
    reason: string;
  }): Promise<ExemptionsRow> {
    const result = await this.db.query<ExemptionsRow>(
      `INSERT INTO disc_exemptions
         (club_id, player_id, sanction_id, reason)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.sanctionId,
        input.reason,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create exemptions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    exemptionsId: string,
  ): Promise<ExemptionsRow | null> {
    const result = await this.db.query<ExemptionsRow>(
      `SELECT * FROM disc_exemptions
       WHERE club_id = $1 AND id = $2`,
      [clubId, exemptionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ExemptionsListOptions,
  ): Promise<{ rows: ExemptionsRow[]; total: number }> {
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
      this.db.query<ExemptionsRow>(
        `SELECT r.* FROM disc_exemptions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM disc_exemptions r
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
    exemptionsId: string,
    fields: {
      playerId?: string;
      sanctionId?: string;
      reason?: string;
      status?: string;
    },
  ): Promise<ExemptionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, exemptionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.sanctionId !== undefined) {
      push("sanction_id", fields.sanctionId);
    }
    if (fields.reason !== undefined) {
      push("reason", fields.reason);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, exemptionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ExemptionsRow>(
      `UPDATE disc_exemptions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
