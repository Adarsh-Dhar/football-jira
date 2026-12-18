import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedFixtureName } from "../utils/joined-names.utils.ts";

export interface OppositionAnalysisRow {
  id: string;
  club_id: string;
  fixture_id: string | null;
  opponent: string;
  summary_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface OppositionAnalysisListOptions {
  fixtureId?: string;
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

export function toOppositionAnalysis(row: OppositionAnalysisRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    fixtureName: joinedFixtureName(row),
    opponent: row.opponent,
    summaryRef: row.summary_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type OppositionAnalysis = ReturnType<
  typeof toOppositionAnalysis
>;

export class OppositionAnalysisRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId?: string;
    opponent: string;
    summaryRef?: string;
  }): Promise<OppositionAnalysisRow> {
    const result = await this.db.query<OppositionAnalysisRow>(
      `INSERT INTO tact_opposition_analyses
         (club_id, fixture_id, opponent, summary_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId ?? null,
        input.opponent,
        input.summaryRef ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create opposition analysis");
    }
    return row;
  }

  async findById(
    clubId: string,
    analysisId: string,
  ): Promise<OppositionAnalysisRow | null> {
    const result = await this.db.query<OppositionAnalysisRow>(
      `SELECT a.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
       FROM tact_opposition_analyses a
       LEFT JOIN fixt_fixtures fx
             ON fx.club_id = a.club_id AND fx.id = a.fixture_id
       WHERE a.club_id = $1 AND a.id = $2`,
      [clubId, analysisId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: OppositionAnalysisListOptions,
  ): Promise<{ rows: OppositionAnalysisRow[]; total: number }> {
    const conditions = ["a.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.fixtureId) {
      add("a.fixture_id = ?", options.fixtureId);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`a.opponent ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<OppositionAnalysisRow>(
        `SELECT a.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
         FROM tact_opposition_analyses a
         LEFT JOIN fixt_fixtures fx
               ON fx.club_id = a.club_id AND fx.id = a.fixture_id
         WHERE ${where}
         ORDER BY a.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM tact_opposition_analyses a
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
    analysisId: string,
    fields: {
      fixtureId?: string | null;
      opponent?: string;
      summaryRef?: string | null;
    },
  ): Promise<OppositionAnalysisRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, analysisId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.opponent !== undefined) {
      push("opponent", fields.opponent);
    }
    if (fields.summaryRef !== undefined) {
      push("summary_ref", fields.summaryRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, analysisId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<OppositionAnalysisRow>(
      `UPDATE tact_opposition_analyses
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
