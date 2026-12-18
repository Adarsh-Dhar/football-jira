import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedCompetitionName } from "../utils/joined-names.utils.ts";

export interface FixtureRow {
  id: string;
  club_id: string;
  competition_id: string | null;
  opponent: string;
  kickoff_at: string | Date;
  venue: string | null;
  home_away: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  competition_name?: string | null;
}

export interface FixtureListOptions {
  status?: string;
  competitionId?: string;
  from?: string;
  to?: string;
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

export function toFixture(row: FixtureRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    competitionId: row.competition_id ?? undefined,
    competitionName: joinedCompetitionName(row),
    opponent: row.opponent,
    kickoffAt: iso(row.kickoff_at),
    venue: row.venue ?? undefined,
    homeAway: row.home_away ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Fixture = ReturnType<typeof toFixture>;

export class FixtureRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    competitionId?: string;
    opponent: string;
    kickoffAt: string;
    venue?: string;
    homeAway?: string;
  }): Promise<FixtureRow> {
    const result = await this.db.query<FixtureRow>(
      `INSERT INTO fixt_fixtures
         (club_id, competition_id, opponent, kickoff_at, venue, home_away)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.competitionId ?? null,
        input.opponent,
        input.kickoffAt,
        input.venue ?? null,
        input.homeAway ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create fixture");
    }
    return row;
  }

  async findById(
    clubId: string,
    fixtureId: string,
  ): Promise<FixtureRow | null> {
    const result = await this.db.query<FixtureRow>(
      `SELECT f.*, c.name AS competition_name
       FROM fixt_fixtures f
       LEFT JOIN fixt_competitions c
             ON c.club_id = f.club_id AND c.id = f.competition_id
       WHERE f.club_id = $1 AND f.id = $2`,
      [clubId, fixtureId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FixtureListOptions,
  ): Promise<{ rows: FixtureRow[]; total: number }> {
    const conditions = ["f.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("f.status = ?", options.status);
    }
    if (options.competitionId) {
      add("f.competition_id = ?", options.competitionId);
    }
    if (options.from) {
      add("f.kickoff_at >= ?", options.from);
    }
    if (options.to) {
      add("f.kickoff_at <= ?", options.to);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`f.opponent ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FixtureRow>(
        `SELECT f.*, c.name AS competition_name
         FROM fixt_fixtures f
         LEFT JOIN fixt_competitions c
               ON c.club_id = f.club_id AND c.id = f.competition_id
         WHERE ${where}
         ORDER BY f.kickoff_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fixt_fixtures f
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
    fixtureId: string,
    fields: {
      competitionId?: string | null;
      opponent?: string;
      kickoffAt?: string;
      venue?: string | null;
      homeAway?: string | null;
      status?: string;
    },
  ): Promise<FixtureRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, fixtureId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.competitionId !== undefined) {
      push("competition_id", fields.competitionId);
    }
    if (fields.opponent !== undefined) {
      push("opponent", fields.opponent);
    }
    if (fields.kickoffAt !== undefined) {
      push("kickoff_at", fields.kickoffAt);
    }
    if (fields.venue !== undefined) {
      push("venue", fields.venue);
    }
    if (fields.homeAway !== undefined) {
      push("home_away", fields.homeAway);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, fixtureId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<FixtureRow>(
      `UPDATE fixt_fixtures
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
