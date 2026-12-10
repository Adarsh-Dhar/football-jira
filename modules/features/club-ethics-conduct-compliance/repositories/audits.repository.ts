import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AuditsRow {
  id: string;
  club_id: string;
  title: string;
  scope: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AuditsListOptions {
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

export function toAudits(row: AuditsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    scope: row.scope ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Audits = ReturnType<typeof toAudits>;

export class AuditsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    scope?: string;
    dueOn?: string;
  }): Promise<AuditsRow> {
    const result = await this.db.query<AuditsRow>(
      `INSERT INTO ethics_audits
         (club_id, title, scope, due_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.scope,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create audits record");
    }
    return row;
  }

  async findById(
    clubId: string,
    auditsId: string,
  ): Promise<AuditsRow | null> {
    const result = await this.db.query<AuditsRow>(
      `SELECT * FROM ethics_audits
       WHERE club_id = $1 AND id = $2`,
      [clubId, auditsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AuditsListOptions,
  ): Promise<{ rows: AuditsRow[]; total: number }> {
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
      this.db.query<AuditsRow>(
        `SELECT r.* FROM ethics_audits r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_audits r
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
    auditsId: string,
    fields: {
      title?: string;
      scope?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<AuditsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, auditsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.scope !== undefined) {
      push("scope", fields.scope);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, auditsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AuditsRow>(
      `UPDATE ethics_audits
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
