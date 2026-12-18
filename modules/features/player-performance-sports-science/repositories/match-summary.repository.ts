import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName, joinedFixtureName } from "../utils/joined-names.utils.ts";

export interface MatchSummaryRow {
  id: string;
  club_id: string;
  fixture_id: string;
  player_id: string;
  summary_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name: string | null;
  fixture_opponent: string | null;
  fixture_kickoff_at: string | Date | null;
}

export interface MatchSummaryListOptions {
  fixtureId?: string;
  playerId?: string;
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

export function toMatchSummary(row: MatchSummaryRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    fixtureName: joinedFixtureName(row),
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    summaryRef: row.summary_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchSummary = ReturnType<typeof toMatchSummary>;

export class MatchSummaryRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    playerId: string;
    summaryRef?: string;
  }): Promise<MatchSummaryRow> {
    const result = await this.db.query<MatchSummaryRow>(
      `INSERT INTO perf_match_summaries
         (club_id, fixture_id, player_id, summary_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.playerId,
        input.summaryRef ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create match summary");
    }
    return row;
  }

  async findById(
    clubId: string,
    summaryId: string,
  ): Promise<MatchSummaryRow | null> {
    const result = await this.db.query<MatchSummaryRow>(
      `SELECT s.*, p.full_name AS player_name, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
       FROM perf_match_summaries s
       LEFT JOIN squad_players p
             ON p.club_id = s.club_id AND p.id = s.player_id
       LEFT JOIN fixt_fixtures fx
             ON fx.club_id = s.club_id AND fx.id = s.fixture_id
       WHERE s.club_id = $1 AND s.id = $2`,
      [clubId, summaryId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MatchSummaryListOptions,
  ): Promise<{ rows: MatchSummaryRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.fixtureId) {
      add("s.fixture_id = ?", options.fixtureId);
    }
    if (options.playerId) {
      add("s.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MatchSummaryRow>(
        `SELECT s.*, p.full_name AS player_name, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
         FROM perf_match_summaries s
         LEFT JOIN squad_players p
               ON p.club_id = s.club_id AND p.id = s.player_id
         LEFT JOIN fixt_fixtures fx
               ON fx.club_id = s.club_id AND fx.id = s.fixture_id
         WHERE ${where}
         ORDER BY s.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_match_summaries s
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
    summaryId: string,
    fields: {
      fixtureId?: string;
      playerId?: string;
      summaryRef?: string | null;
    },
  ): Promise<MatchSummaryRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, summaryId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.summaryRef !== undefined) {
      push("summary_ref", fields.summaryRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, summaryId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MatchSummaryRow>(
      `UPDATE perf_match_summaries
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
