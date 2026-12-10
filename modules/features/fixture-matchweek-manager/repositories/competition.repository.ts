import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CompetitionRow {
  id: string;
  club_id: string;
  name: string;
  season: string;
  competition_type: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CompetitionListOptions {
  status?: string;
  season?: string;
  search?: string;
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

export function toCompetition(row: CompetitionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    season: row.season,
    competitionType: row.competition_type ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Competition = ReturnType<typeof toCompetition>;

export class CompetitionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    season: string;
    competitionType?: string;
  }): Promise<CompetitionRow> {
    const result = await this.db.query<CompetitionRow>(
      `INSERT INTO fixt_competitions
         (club_id, name, season, competition_type)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.season,
        input.competitionType ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create competition");
    }
    return row;
  }

  async findById(
    clubId: string,
    competitionId: string,
  ): Promise<CompetitionRow | null> {
    const result = await this.db.query<CompetitionRow>(
      `SELECT * FROM fixt_competitions
       WHERE club_id = $1 AND id = $2`,
      [clubId, competitionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CompetitionListOptions,
  ): Promise<{ rows: CompetitionRow[]; total: number }> {
    const conditions = ["c.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("c.status = ?", options.status);
    }
    if (options.season) {
      add("c.season = ?", options.season);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`c.name ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<CompetitionRow>(
        `SELECT c.* FROM fixt_competitions c
         WHERE ${where}
         ORDER BY c.season DESC, c.name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fixt_competitions c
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
    competitionId: string,
    fields: {
      name?: string;
      season?: string;
      competitionType?: string;
      status?: string;
    },
  ): Promise<CompetitionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, competitionId];

    const columns: Record<string, string> = {
      name: "name",
      season: "season",
      competitionType: "competition_type",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, competitionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<CompetitionRow>(
      `UPDATE fixt_competitions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
