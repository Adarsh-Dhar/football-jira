import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MatchOfficialsRow {
  id: string;
  club_id: string;
  fixture_id: string;
  official_name: string;
  role: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MatchOfficialsListOptions {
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

export function toMatchOfficials(row: MatchOfficialsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    officialName: row.official_name ?? undefined,
    role: row.role ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchOfficials = ReturnType<typeof toMatchOfficials>;

export class MatchOfficialsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    officialName: string;
    role: string;
  }): Promise<MatchOfficialsRow> {
    const result = await this.db.query<MatchOfficialsRow>(
      `INSERT INTO comp_match_officials
         (club_id, fixture_id, official_name, role)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.officialName,
        input.role,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create match-officials record");
    }
    return row;
  }

  async findById(
    clubId: string,
    match_officialsId: string,
  ): Promise<MatchOfficialsRow | null> {
    const result = await this.db.query<MatchOfficialsRow>(
      `SELECT * FROM comp_match_officials
       WHERE club_id = $1 AND id = $2`,
      [clubId, match_officialsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchOfficialsListOptions,
  ): Promise<{ rows: MatchOfficialsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MatchOfficialsRow>(
        `SELECT r.* FROM comp_match_officials r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_match_officials r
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
    match_officialsId: string,
    fields: {
      fixtureId?: string;
      officialName?: string;
      role?: string;
    },
  ): Promise<MatchOfficialsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, match_officialsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.officialName !== undefined) {
      push("official_name", fields.officialName);
    }
    if (fields.role !== undefined) {
      push("role", fields.role);
    }

    if (sets.length === 0) {
      return this.findById(clubId, match_officialsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MatchOfficialsRow>(
      `UPDATE comp_match_officials
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
