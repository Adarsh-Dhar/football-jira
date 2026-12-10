import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface StatementsRow {
  id: string;
  club_id: string;
  incident_id: string | null;
  title: string;
  body_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface StatementsListOptions {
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

export function toStatements(row: StatementsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    incidentId: row.incident_id ?? undefined,
    title: row.title ?? undefined,
    bodyRef: row.body_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Statements = ReturnType<typeof toStatements>;

export class StatementsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    incidentId?: string;
    title: string;
    bodyRef?: string;
  }): Promise<StatementsRow> {
    const result = await this.db.query<StatementsRow>(
      `INSERT INTO ppr_statements
         (club_id, incident_id, title, body_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.incidentId,
        input.title,
        input.bodyRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create statements record");
    }
    return row;
  }

  async findById(
    clubId: string,
    statementsId: string,
  ): Promise<StatementsRow | null> {
    const result = await this.db.query<StatementsRow>(
      `SELECT * FROM ppr_statements
       WHERE club_id = $1 AND id = $2`,
      [clubId, statementsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: StatementsListOptions,
  ): Promise<{ rows: StatementsRow[]; total: number }> {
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
      this.db.query<StatementsRow>(
        `SELECT r.* FROM ppr_statements r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_statements r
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
    statementsId: string,
    fields: {
      incidentId?: string;
      title?: string;
      bodyRef?: string;
      status?: string;
    },
  ): Promise<StatementsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, statementsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.incidentId !== undefined) {
      push("incident_id", fields.incidentId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.bodyRef !== undefined) {
      push("body_ref", fields.bodyRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, statementsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<StatementsRow>(
      `UPDATE ppr_statements
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
