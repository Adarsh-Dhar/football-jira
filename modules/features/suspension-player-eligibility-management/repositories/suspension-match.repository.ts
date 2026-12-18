import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedSuspensionName, joinedFixtureName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface SuspensionMatchRow {
  id: string;
  club_id: string;
  suspension_id: string;
  fixture_id: string;
  served: boolean | null;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  suspension_competition?: string | null;
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface SuspensionMatchListOptions {
  suspensionId?: string;
  fixtureId?: string;
  served?: boolean;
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

export function toSuspensionMatch(row: SuspensionMatchRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    suspensionId: row.suspension_id,
    fixtureId: row.fixture_id,
    served: row.served ?? false,
    suspensionName: joinedSuspensionName(row),
    fixtureName: joinedFixtureName(row),
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SuspensionMatch = ReturnType<typeof toSuspensionMatch>;

export class SuspensionMatchRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    suspensionId: string;
    fixtureId: string;
    served?: boolean;
  }): Promise<SuspensionMatchRow> {
    const result = await this.db.query<SuspensionMatchRow>(
      `INSERT INTO elig_suspension_matches
         (club_id, suspension_id, fixture_id, served)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.suspensionId,
        input.fixtureId,
        input.served ?? false,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create suspension match");
    }
    return row;
  }

  async findById(
    clubId: string,
    matchId: string,
  ): Promise<SuspensionMatchRow | null> {
    const result = await this.db.query<SuspensionMatchRow>(
      `SELECT m.*, p.full_name AS player_name, su.competition AS suspension_competition, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at FROM elig_suspension_matches m
       LEFT JOIN elig_suspensions su
             ON su.club_id = m.club_id AND su.id = m.suspension_id
           LEFT JOIN squad_players p
             ON p.club_id = su.club_id AND p.id = su.player_id
           LEFT JOIN fixt_fixtures fx
             ON fx.club_id = m.club_id AND fx.id = m.fixture_id
       WHERE m.club_id = $1 AND m.id = $2`,
      [clubId, matchId],
    );
    return result.rows[0] ?? null;
  }

  async findBySuspensionAndFixture(
    clubId: string,
    suspensionId: string,
    fixtureId: string,
  ): Promise<SuspensionMatchRow | null> {
    const result = await this.db.query<SuspensionMatchRow>(
      `SELECT * FROM elig_suspension_matches
       WHERE club_id = $1 AND suspension_id = $2
         AND fixture_id = $3
       LIMIT 1`,
      [clubId, suspensionId, fixtureId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SuspensionMatchListOptions,
  ): Promise<{ rows: SuspensionMatchRow[]; total: number }> {
    const conditions = ["m.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.suspensionId) {
      add("m.suspension_id = ?", options.suspensionId);
    }
    if (options.fixtureId) {
      add("m.fixture_id = ?", options.fixtureId);
    }
    if (options.served !== undefined) {
      add("m.served = ?", options.served);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SuspensionMatchRow>(
        `SELECT m.*, p.full_name AS player_name, su.competition AS suspension_competition, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at FROM elig_suspension_matches m
         LEFT JOIN elig_suspensions su
             ON su.club_id = m.club_id AND su.id = m.suspension_id
           LEFT JOIN squad_players p
             ON p.club_id = su.club_id AND p.id = su.player_id
           LEFT JOIN fixt_fixtures fx
             ON fx.club_id = m.club_id AND fx.id = m.fixture_id
         WHERE ${where}
         ORDER BY m.created_at
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_suspension_matches m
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
    matchId: string,
    fields: {
      suspensionId?: string;
      fixtureId?: string;
      served?: boolean;
    },
  ): Promise<SuspensionMatchRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, matchId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.suspensionId !== undefined) {
      push("suspension_id", fields.suspensionId);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.served !== undefined) {
      push("served", fields.served);
    }

    if (sets.length === 0) {
      return this.findById(clubId, matchId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SuspensionMatchRow>(
      `UPDATE elig_suspension_matches
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** All match records for one suspension. */
  async listForSuspension(
    clubId: string,
    suspensionId: string,
  ): Promise<SuspensionMatchRow[]> {
    const result = await this.db.query<SuspensionMatchRow>(
      `SELECT * FROM elig_suspension_matches
       WHERE club_id = $1 AND suspension_id = $2`,
      [clubId, suspensionId],
    );
    return result.rows;
  }

  async countServedForSuspension(
    clubId: string,
    suspensionId: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM elig_suspension_matches
       WHERE club_id = $1 AND suspension_id = $2
         AND served = true`,
      [clubId, suspensionId],
    );
    return Number(result.rows[0]?.count ?? 0);
  }
}
