import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CompetitionRegistrationsRow {
  id: string;
  club_id: string;
  competition: string;
  season: string;
  deadline_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CompetitionRegistrationsListOptions {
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

export function toCompetitionRegistrations(row: CompetitionRegistrationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    competition: row.competition ?? undefined,
    season: row.season ?? undefined,
    deadlineOn: row.deadline_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type CompetitionRegistrations = ReturnType<typeof toCompetitionRegistrations>;

export class CompetitionRegistrationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    competition: string;
    season: string;
    deadlineOn?: string;
  }): Promise<CompetitionRegistrationsRow> {
    const result = await this.db.query<CompetitionRegistrationsRow>(
      `INSERT INTO comp_competition_registrations
         (club_id, competition, season, deadline_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.competition,
        input.season,
        input.deadlineOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create competition-registrations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    competition_registrationsId: string,
  ): Promise<CompetitionRegistrationsRow | null> {
    const result = await this.db.query<CompetitionRegistrationsRow>(
      `SELECT * FROM comp_competition_registrations
       WHERE club_id = $1 AND id = $2`,
      [clubId, competition_registrationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CompetitionRegistrationsListOptions,
  ): Promise<{ rows: CompetitionRegistrationsRow[]; total: number }> {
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
      this.db.query<CompetitionRegistrationsRow>(
        `SELECT r.* FROM comp_competition_registrations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_competition_registrations r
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
    competition_registrationsId: string,
    fields: {
      competition?: string;
      season?: string;
      deadlineOn?: string;
      status?: string;
    },
  ): Promise<CompetitionRegistrationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, competition_registrationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.competition !== undefined) {
      push("competition", fields.competition);
    }
    if (fields.season !== undefined) {
      push("season", fields.season);
    }
    if (fields.deadlineOn !== undefined) {
      push("deadline_on", fields.deadlineOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, competition_registrationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CompetitionRegistrationsRow>(
      `UPDATE comp_competition_registrations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
