import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CrisisCasesRow {
  id: string;
  club_id: string;
  title: string;
  severity: string | null;
  plan: string | null;
  owner_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CrisisCasesListOptions {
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

export function toCrisisCases(row: CrisisCasesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    severity: row.severity ?? undefined,
    plan: row.plan ?? undefined,
    ownerId: row.owner_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CrisisCases = ReturnType<typeof toCrisisCases>;

export class CrisisCasesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    severity?: string;
    plan?: string;
    ownerId?: string;
  }): Promise<CrisisCasesRow> {
    const result = await this.db.query<CrisisCasesRow>(
      `INSERT INTO mktg_crisis_cases
         (club_id, title, severity, plan, owner_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.severity,
        input.plan,
        input.ownerId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create crisis-cases record");
    }
    return row;
  }

  async findById(
    clubId: string,
    crisis_casesId: string,
  ): Promise<CrisisCasesRow | null> {
    const result = await this.db.query<CrisisCasesRow>(
      `SELECT * FROM mktg_crisis_cases
       WHERE club_id = $1 AND id = $2`,
      [clubId, crisis_casesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CrisisCasesListOptions,
  ): Promise<{ rows: CrisisCasesRow[]; total: number }> {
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
      this.db.query<CrisisCasesRow>(
        `SELECT r.* FROM mktg_crisis_cases r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mktg_crisis_cases r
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
    crisis_casesId: string,
    fields: {
      title?: string;
      severity?: string;
      plan?: string;
      ownerId?: string;
      status?: string;
    },
  ): Promise<CrisisCasesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, crisis_casesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.severity !== undefined) {
      push("severity", fields.severity);
    }
    if (fields.plan !== undefined) {
      push("plan", fields.plan);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, crisis_casesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CrisisCasesRow>(
      `UPDATE mktg_crisis_cases
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
