import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SecurityPlansRow {
  id: string;
  club_id: string;
  title: string;
  fixture_id: string | null;
  plan_type: string | null;
  document_key: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SecurityPlansListOptions {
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

export function toSecurityPlans(row: SecurityPlansRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    fixtureId: row.fixture_id ?? undefined,
    planType: row.plan_type ?? undefined,
    documentKey: row.document_key ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SecurityPlans = ReturnType<typeof toSecurityPlans>;

export class SecurityPlansRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    fixtureId?: string;
    planType?: string;
    documentKey?: string;
  }): Promise<SecurityPlansRow> {
    const result = await this.db.query<SecurityPlansRow>(
      `INSERT INTO sec_security_plans
         (club_id, title, fixture_id, plan_type, document_key)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.fixtureId,
        input.planType,
        input.documentKey,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create security-plans record");
    }
    return row;
  }

  async findById(
    clubId: string,
    security_plansId: string,
  ): Promise<SecurityPlansRow | null> {
    const result = await this.db.query<SecurityPlansRow>(
      `SELECT * FROM sec_security_plans
       WHERE club_id = $1 AND id = $2`,
      [clubId, security_plansId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SecurityPlansListOptions,
  ): Promise<{ rows: SecurityPlansRow[]; total: number }> {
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
      this.db.query<SecurityPlansRow>(
        `SELECT r.* FROM sec_security_plans r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sec_security_plans r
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
    security_plansId: string,
    fields: {
      title?: string;
      fixtureId?: string;
      planType?: string;
      documentKey?: string;
      status?: string;
    },
  ): Promise<SecurityPlansRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, security_plansId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.planType !== undefined) {
      push("plan_type", fields.planType);
    }
    if (fields.documentKey !== undefined) {
      push("document_key", fields.documentKey);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, security_plansId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SecurityPlansRow>(
      `UPDATE sec_security_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
