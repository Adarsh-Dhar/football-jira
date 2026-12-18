import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RenewalRow {
  id: string;
  club_id: string;
  title: string;
  contract_id: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  contract_name?: string | null;
}

export interface RenewalListOptions {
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

export function toRenewal(row: RenewalRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    contractId: optIso(row.contract_id),
    contractName: row.contract_name ?? undefined,
    dueOn: optIso(row.due_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Renewal = ReturnType<typeof toRenewal>;

export class RenewalRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    contractId?: string;
    dueOn?: string;
  }): Promise<RenewalRow> {
    const result = await this.db.query<RenewalRow>(
      `INSERT INTO ctr_renewals
         (club_id, title, contract_id, due_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.contractId ?? null,
        input.dueOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create renewal");
    }
    return row;
  }

  async findById(
    clubId: string,
    renewalId: string,
  ): Promise<RenewalRow | null> {
    const result = await this.db.query<RenewalRow>(
      `SELECT r.*, c.title AS contract_name
       FROM ctr_renewals r
       LEFT JOIN ctr_contracts c
             ON c.club_id = r.club_id AND c.id = r.contract_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, renewalId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RenewalListOptions,
  ): Promise<{ rows: RenewalRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RenewalRow>(
        `SELECT r.*, c.title AS contract_name
         FROM ctr_renewals r
         LEFT JOIN ctr_contracts c
               ON c.club_id = r.club_id AND c.id = r.contract_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_renewals r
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
    renewalId: string,
    fields: {
      title?: string;
      contractId?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<RenewalRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, renewalId];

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
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, renewalId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<RenewalRow>(
      `UPDATE ctr_renewals
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
