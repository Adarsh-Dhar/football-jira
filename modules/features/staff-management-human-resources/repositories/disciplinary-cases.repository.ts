import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DisciplinaryCasesRow {
  id: string;
  club_id: string;
  staff_id: string;
  summary: string;
  opened_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DisciplinaryCasesListOptions {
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

export function toDisciplinaryCases(row: DisciplinaryCasesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    summary: row.summary ?? undefined,
    openedOn: row.opened_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DisciplinaryCases = ReturnType<typeof toDisciplinaryCases>;

export class DisciplinaryCasesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    summary: string;
    openedOn?: string;
  }): Promise<DisciplinaryCasesRow> {
    const result = await this.db.query<DisciplinaryCasesRow>(
      `INSERT INTO hr_disciplinary_cases
         (club_id, staff_id, summary, opened_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.summary,
        input.openedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create disciplinary-cases record");
    }
    return row;
  }

  async findById(
    clubId: string,
    disciplinary_casesId: string,
  ): Promise<DisciplinaryCasesRow | null> {
    const result = await this.db.query<DisciplinaryCasesRow>(
      `SELECT * FROM hr_disciplinary_cases
       WHERE club_id = $1 AND id = $2`,
      [clubId, disciplinary_casesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DisciplinaryCasesListOptions,
  ): Promise<{ rows: DisciplinaryCasesRow[]; total: number }> {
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
      this.db.query<DisciplinaryCasesRow>(
        `SELECT r.* FROM hr_disciplinary_cases r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_disciplinary_cases r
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
    disciplinary_casesId: string,
    fields: {
      staffId?: string;
      summary?: string;
      openedOn?: string;
      status?: string;
    },
  ): Promise<DisciplinaryCasesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, disciplinary_casesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.openedOn !== undefined) {
      push("opened_on", fields.openedOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, disciplinary_casesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DisciplinaryCasesRow>(
      `UPDATE hr_disciplinary_cases
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
