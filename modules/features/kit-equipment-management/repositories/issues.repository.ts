import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface IssuesRow {
  id: string;
  club_id: string;
  item_id: string;
  issued_to_id: string;
  issued_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface IssuesListOptions {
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

export function toIssues(row: IssuesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    itemId: row.item_id ?? undefined,
    issuedToId: row.issued_to_id ?? undefined,
    issuedOn: row.issued_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Issues = ReturnType<typeof toIssues>;

export class IssuesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    itemId: string;
    issuedToId: string;
    issuedOn?: string;
  }): Promise<IssuesRow> {
    const result = await this.db.query<IssuesRow>(
      `INSERT INTO kit_issues
         (club_id, item_id, issued_to_id, issued_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.itemId,
        input.issuedToId,
        input.issuedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create issues record");
    }
    return row;
  }

  async findById(
    clubId: string,
    issuesId: string,
  ): Promise<IssuesRow | null> {
    const result = await this.db.query<IssuesRow>(
      `SELECT * FROM kit_issues
       WHERE club_id = $1 AND id = $2`,
      [clubId, issuesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: IssuesListOptions,
  ): Promise<{ rows: IssuesRow[]; total: number }> {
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
      this.db.query<IssuesRow>(
        `SELECT r.* FROM kit_issues r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_issues r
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
    issuesId: string,
    fields: {
      itemId?: string;
      issuedToId?: string;
      issuedOn?: string;
      status?: string;
    },
  ): Promise<IssuesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, issuesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.itemId !== undefined) {
      push("item_id", fields.itemId);
    }
    if (fields.issuedToId !== undefined) {
      push("issued_to_id", fields.issuedToId);
    }
    if (fields.issuedOn !== undefined) {
      push("issued_on", fields.issuedOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, issuesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<IssuesRow>(
      `UPDATE kit_issues
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
