import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface PoliciesRow {
  id: string;
  club_id: string;
  title: string;
  version: string | null;
  owner_id: string | null;
  review_on: string | null;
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
    version: row.version ?? undefined,
    ownerId: row.owner_id ?? undefined,
    reviewOn: row.review_on ?? undefined,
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
    version?: string;
    ownerId?: string;
    reviewOn?: string;
  }): Promise<PoliciesRow> {
    const result = await this.db.query<PoliciesRow>(
      `INSERT INTO gov_policies
         (club_id, title, version, owner_id, review_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.version,
        input.ownerId,
        input.reviewOn,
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
      `SELECT * FROM gov_policies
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
        `SELECT r.* FROM gov_policies r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_policies r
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
      version?: string;
      ownerId?: string;
      reviewOn?: string;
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
    if (fields.version !== undefined) {
      push("version", fields.version);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.reviewOn !== undefined) {
      push("review_on", fields.reviewOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, policiesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<PoliciesRow>(
      `UPDATE gov_policies
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
