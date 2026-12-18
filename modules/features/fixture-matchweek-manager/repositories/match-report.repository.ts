import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedFixtureName } from "../utils/joined-names.utils.ts";

export interface MatchReportRow {
  id: string;
  club_id: string;
  fixture_id: string;
  summary: string | null;
  score: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface MatchReportListOptions {
  status?: string;
  fixtureId?: string;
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

export function toMatchReport(row: MatchReportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    fixtureName: joinedFixtureName(row),
    summary: row.summary ?? undefined,
    score: row.score ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchReport = ReturnType<typeof toMatchReport>;

export class MatchReportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    summary?: string;
    score?: string;
  }): Promise<MatchReportRow> {
    const result = await this.db.query<MatchReportRow>(
      `INSERT INTO fixt_match_reports
         (club_id, fixture_id, summary, score)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.summary ?? null,
        input.score ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create match report");
    }
    return row;
  }

  async findById(
    clubId: string,
    reportId: string,
  ): Promise<MatchReportRow | null> {
    const result = await this.db.query<MatchReportRow>(
      `SELECT r.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
       FROM fixt_match_reports r
       LEFT JOIN fixt_fixtures fx
             ON fx.club_id = r.club_id AND fx.id = r.fixture_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, reportId],
    );
    return result.rows[0] ?? null;
  }

  async findByFixture(
    clubId: string,
    fixtureId: string,
  ): Promise<MatchReportRow | null> {
    const result = await this.db.query<MatchReportRow>(
      `SELECT * FROM fixt_match_reports
       WHERE club_id = $1 AND fixture_id = $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, fixtureId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchReportListOptions,
  ): Promise<{ rows: MatchReportRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("r.status = ?", options.status);
    }
    if (options.fixtureId) {
      add("r.fixture_id = ?", options.fixtureId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MatchReportRow>(
        `SELECT r.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
         FROM fixt_match_reports r
         LEFT JOIN fixt_fixtures fx
               ON fx.club_id = r.club_id AND fx.id = r.fixture_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fixt_match_reports r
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
    reportId: string,
    fields: {
      summary?: string | null;
      score?: string | null;
      status?: string;
    },
  ): Promise<MatchReportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, reportId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.score !== undefined) {
      push("score", fields.score);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, reportId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MatchReportRow>(
      `UPDATE fixt_match_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
