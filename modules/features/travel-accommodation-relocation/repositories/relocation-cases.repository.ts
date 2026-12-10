import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RelocationCasesRow {
  id: string;
  club_id: string;
  person_id: string;
  person_type: string;
  arrival_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RelocationCasesListOptions {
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

export function toRelocationCases(row: RelocationCasesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    personId: row.person_id ?? undefined,
    personType: row.person_type ?? undefined,
    arrivalOn: row.arrival_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RelocationCases = ReturnType<typeof toRelocationCases>;

export class RelocationCasesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    personId: string;
    personType: string;
    arrivalOn?: string;
  }): Promise<RelocationCasesRow> {
    const result = await this.db.query<RelocationCasesRow>(
      `INSERT INTO accom_relocation_cases
         (club_id, person_id, person_type, arrival_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.personId,
        input.personType,
        input.arrivalOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create relocation-cases record");
    }
    return row;
  }

  async findById(
    clubId: string,
    relocation_casesId: string,
  ): Promise<RelocationCasesRow | null> {
    const result = await this.db.query<RelocationCasesRow>(
      `SELECT * FROM accom_relocation_cases
       WHERE club_id = $1 AND id = $2`,
      [clubId, relocation_casesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RelocationCasesListOptions,
  ): Promise<{ rows: RelocationCasesRow[]; total: number }> {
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
      this.db.query<RelocationCasesRow>(
        `SELECT r.* FROM accom_relocation_cases r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_relocation_cases r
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
    relocation_casesId: string,
    fields: {
      personId?: string;
      personType?: string;
      arrivalOn?: string;
      status?: string;
    },
  ): Promise<RelocationCasesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, relocation_casesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.personType !== undefined) {
      push("person_type", fields.personType);
    }
    if (fields.arrivalOn !== undefined) {
      push("arrival_on", fields.arrivalOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, relocation_casesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RelocationCasesRow>(
      `UPDATE accom_relocation_cases
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
