import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedFixtureName } from "../utils/joined-names.utils.ts";

export interface KickoffChangeRow {
  id: string;
  club_id: string;
  fixture_id: string;
  previous_kickoff: string | Date | null;
  new_kickoff: string | Date;
  reason: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  fixture_opponent?: string | null;
  fixture_kickoff_at?: string | Date | null;
}

export interface KickoffChangeListOptions {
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

export function toKickoffChange(row: KickoffChangeRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id,
    fixtureName: joinedFixtureName(row),
    previousKickoff: iso(row.previous_kickoff) ?? undefined,
    newKickoff: iso(row.new_kickoff),
    reason: row.reason ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type KickoffChange = ReturnType<typeof toKickoffChange>;

export class KickoffChangeRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId: string;
    previousKickoff?: string | null;
    newKickoff: string;
    reason?: string;
  }): Promise<KickoffChangeRow> {
    const result = await this.db.query<KickoffChangeRow>(
      `INSERT INTO fixt_kickoff_changes
         (club_id, fixture_id, previous_kickoff, new_kickoff, reason)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.previousKickoff ?? null,
        input.newKickoff,
        input.reason ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create kickoff change");
    }
    return row;
  }

  async findById(
    clubId: string,
    changeId: string,
  ): Promise<KickoffChangeRow | null> {
    const result = await this.db.query<KickoffChangeRow>(
      `SELECT k.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
       FROM fixt_kickoff_changes k
       LEFT JOIN fixt_fixtures fx
             ON fx.club_id = k.club_id AND fx.id = k.fixture_id
       WHERE k.club_id = $1 AND k.id = $2`,
      [clubId, changeId],
    );
    return result.rows[0] ?? null;
  }

  async findProposedForFixture(
    clubId: string,
    fixtureId: string,
  ): Promise<KickoffChangeRow | null> {
    const result = await this.db.query<KickoffChangeRow>(
      `SELECT * FROM fixt_kickoff_changes
       WHERE club_id = $1 AND fixture_id = $2 AND status = 'proposed'
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, fixtureId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: KickoffChangeListOptions,
  ): Promise<{ rows: KickoffChangeRow[]; total: number }> {
    const conditions = ["k.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("k.status = ?", options.status);
    }
    if (options.fixtureId) {
      add("k.fixture_id = ?", options.fixtureId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<KickoffChangeRow>(
        `SELECT k.*, fx.opponent AS fixture_opponent, fx.kickoff_at AS fixture_kickoff_at
         FROM fixt_kickoff_changes k
         LEFT JOIN fixt_fixtures fx
               ON fx.club_id = k.club_id AND fx.id = k.fixture_id
         WHERE ${where}
         ORDER BY k.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fixt_kickoff_changes k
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
    changeId: string,
    fields: {
      previousKickoff?: string | null;
      newKickoff?: string;
      reason?: string | null;
      status?: string;
    },
  ): Promise<KickoffChangeRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, changeId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.previousKickoff !== undefined) {
      push("previous_kickoff", fields.previousKickoff);
    }
    if (fields.newKickoff !== undefined) {
      push("new_kickoff", fields.newKickoff);
    }
    if (fields.reason !== undefined) {
      push("reason", fields.reason);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, changeId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<KickoffChangeRow>(
      `UPDATE fixt_kickoff_changes
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
