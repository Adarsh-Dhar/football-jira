import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface PoliciesRow {
  id: string;
  club_id: string;
  title: string;
  policy_type: string;
  version: string;
  effective_from: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PoliciesListOptions {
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

export function toPolicies(row: PoliciesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    policyType: row.policy_type ?? undefined,
    version: row.version ?? undefined,
    effectiveFrom: row.effective_from ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Policies = ReturnType<typeof toPolicies>;

export class PoliciesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    policyType: string;
    version: string;
    effectiveFrom?: string;
  }): Promise<PoliciesRow> {
    const result = await this.db.query<PoliciesRow>(
      `INSERT INTO ethics_policies
         (club_id, title, policy_type, version, effective_from)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.policyType,
        input.version,
        input.effectiveFrom,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create policies record");
    }
    return row;
  }

  async findById(
    clubId: string,
    policiesId: string,
  ): Promise<PoliciesRow | null> {
    const result = await this.db.query<PoliciesRow>(
      `SELECT * FROM ethics_policies
       WHERE club_id = $1 AND id = $2`,
      [clubId, policiesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: PoliciesListOptions,
  ): Promise<{ rows: PoliciesRow[]; total: number }> {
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
      this.db.query<PoliciesRow>(
        `SELECT r.* FROM ethics_policies r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_policies r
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
    policiesId: string,
    fields: {
      title?: string;
      policyType?: string;
      version?: string;
      effectiveFrom?: string;
      status?: string;
    },
  ): Promise<PoliciesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, policiesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.policyType !== undefined) {
      push("policy_type", fields.policyType);
    }
    if (fields.version !== undefined) {
      push("version", fields.version);
    }
    if (fields.effectiveFrom !== undefined) {
      push("effective_from", fields.effectiveFrom);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, policiesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<PoliciesRow>(
      `UPDATE ethics_policies
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
