import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SupplementApprovalsRow {
  id: string;
  club_id: string;
  player_id: string;
  product: string;
  reason: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SupplementApprovalsListOptions {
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

export function toSupplementApprovals(row: SupplementApprovalsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    product: row.product ?? undefined,
    reason: row.reason ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SupplementApprovals = ReturnType<typeof toSupplementApprovals>;

export class SupplementApprovalsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    product: string;
    reason?: string;
  }): Promise<SupplementApprovalsRow> {
    const result = await this.db.query<SupplementApprovalsRow>(
      `INSERT INTO nutr_supplement_approvals
         (club_id, player_id, product, reason)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.product,
        input.reason,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create supplement-approvals record");
    }
    return row;
  }

  async findById(
    clubId: string,
    supplement_approvalsId: string,
  ): Promise<SupplementApprovalsRow | null> {
    const result = await this.db.query<SupplementApprovalsRow>(
      `SELECT * FROM nutr_supplement_approvals
       WHERE club_id = $1 AND id = $2`,
      [clubId, supplement_approvalsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SupplementApprovalsListOptions,
  ): Promise<{ rows: SupplementApprovalsRow[]; total: number }> {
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
      this.db.query<SupplementApprovalsRow>(
        `SELECT r.* FROM nutr_supplement_approvals r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM nutr_supplement_approvals r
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
    supplement_approvalsId: string,
    fields: {
      playerId?: string;
      product?: string;
      reason?: string;
      status?: string;
    },
  ): Promise<SupplementApprovalsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, supplement_approvalsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.product !== undefined) {
      push("product", fields.product);
    }
    if (fields.reason !== undefined) {
      push("reason", fields.reason);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, supplement_approvalsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SupplementApprovalsRow>(
      `UPDATE nutr_supplement_approvals
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
