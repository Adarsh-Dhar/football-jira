import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MatchweekRow {
  id: string;
  club_id: string;
  label: string;
  starts_on: string | Date;
  ends_on: string | Date;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MatchweekListOptions {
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toMatchweek(row: MatchweekRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    label: row.label,
    startsOn: isoDate(row.starts_on),
    endsOn: isoDate(row.ends_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Matchweek = ReturnType<typeof toMatchweek>;

export class MatchweekRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    label: string;
    startsOn: string;
    endsOn: string;
  }): Promise<MatchweekRow> {
    const result = await this.db.query<MatchweekRow>(
      `INSERT INTO fixt_matchweeks
         (club_id, label, starts_on, ends_on)
       VALUES ($1, $2, $3::date, $4::date)
       RETURNING *`,
      [input.clubId, input.label, input.startsOn, input.endsOn],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchweek");
    }
    return row;
  }

  async findById(
    clubId: string,
    matchweekId: string,
  ): Promise<MatchweekRow | null> {
    const result = await this.db.query<MatchweekRow>(
      `SELECT * FROM fixt_matchweeks
       WHERE club_id = $1 AND id = $2`,
      [clubId, matchweekId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchweekListOptions,
  ): Promise<{ rows: MatchweekRow[]; total: number }> {
    const conditions = ["m.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`m.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MatchweekRow>(
        `SELECT m.* FROM fixt_matchweeks m
         WHERE ${where}
         ORDER BY m.starts_on DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fixt_matchweeks m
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
    matchweekId: string,
    fields: {
      label?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<MatchweekRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, matchweekId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.label !== undefined) {
      push("label", fields.label);
    }
    if (fields.startsOn !== undefined) {
      params.push(fields.startsOn);
      sets.push(`starts_on = $${params.length}::date`);
    }
    if (fields.endsOn !== undefined) {
      params.push(fields.endsOn);
      sets.push(`ends_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, matchweekId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MatchweekRow>(
      `UPDATE fixt_matchweeks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
