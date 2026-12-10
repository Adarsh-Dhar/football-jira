import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ObligationRow {
  id: string;
  club_id: string;
  title: string;
  contract_id: string | null;
  obligation_type: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ObligationListOptions {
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

function optIso(value: string | Date | null | undefined): string | undefined {
  return iso(value) ?? undefined;
}

export function toObligation(row: ObligationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    contractId: optIso(row.contract_id),
    obligationType: optIso(row.obligation_type),
    dueOn: optIso(row.due_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Obligation = ReturnType<typeof toObligation>;

export class ObligationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    contractId?: string;
    obligationType?: string;
    dueOn?: string;
  }): Promise<ObligationRow> {
    const result = await this.db.query<ObligationRow>(
      `INSERT INTO ctr_obligations
         (club_id, title, contract_id, obligation_type, due_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.contractId ?? null,
        input.obligationType ?? null,
        input.dueOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create obligation");
    }
    return row;
  }

  async findById(
    clubId: string,
    obligationId: string,
  ): Promise<ObligationRow | null> {
    const result = await this.db.query<ObligationRow>(
      `SELECT * FROM ctr_obligations
       WHERE club_id = $1 AND id = $2`,
      [clubId, obligationId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ObligationListOptions,
  ): Promise<{ rows: ObligationRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ObligationRow>(
        `SELECT r.* FROM ctr_obligations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_obligations r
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
    obligationId: string,
    fields: {
      title?: string;
      contractId?: string;
      obligationType?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<ObligationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, obligationId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.contractId !== undefined) {
      push("contract_id", fields.contractId);
    }
    if (fields.obligationType !== undefined) {
      push("obligation_type", fields.obligationType);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, obligationId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ObligationRow>(
      `UPDATE ctr_obligations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
