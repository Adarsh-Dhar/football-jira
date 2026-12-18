import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SquadAvailabilityRow {
  id: string;
  club_id: string;
  player_id: string;
  availability_status: string;
  source_module: string;
  effective_from: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface SquadAvailabilityListOptions {
  status?: string;
  availabilityStatus?: string;
  sourceModule?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text === null ? null : text.slice(0, 10);
}

export function toSquadAvailability(row: SquadAvailabilityRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: row.player_name ?? undefined,
    availabilityStatus: row.availability_status,
    sourceModule: row.source_module,
    effectiveFrom: isoDate(row.effective_from) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SquadAvailability = ReturnType<typeof toSquadAvailability>;

export class SquadAvailabilityRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    availabilityStatus: string;
    sourceModule: string;
    effectiveFrom?: string;
    status?: string;
  }): Promise<SquadAvailabilityRow> {
    const result = await this.db.query<SquadAvailabilityRow>(
      `INSERT INTO squad_availability
         (club_id, player_id, availability_status, source_module,
          effective_from, status)
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE),
               COALESCE($6, 'current'))
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.availabilityStatus,
        input.sourceModule,
        input.effectiveFrom ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create availability record");
    }
    return row;
  }

  async findById(
    clubId: string,
    availabilityId: string,
  ): Promise<SquadAvailabilityRow | null> {
    const result = await this.db.query<SquadAvailabilityRow>(
      `SELECT a.*, p.full_name AS player_name
       FROM squad_availability a
       LEFT JOIN squad_players p
             ON p.club_id = a.club_id AND p.id = a.player_id
       WHERE a.club_id = $1 AND a.id = $2`,
      [clubId, availabilityId],
    );
    return result.rows[0] ?? null;
  }

  /** Latest 'current' availability record for a player, if any. */
  async findCurrentForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<SquadAvailabilityRow | null> {
    const result = await this.db.query<SquadAvailabilityRow>(
      `SELECT * FROM squad_availability
       WHERE club_id = $1 AND player_id = $2 AND status = 'current'
       ORDER BY effective_from DESC NULLS LAST, created_at DESC
       LIMIT 1`,
      [clubId, playerId],
    );
    return result.rows[0] ?? null;
  }

  /** All 'current' records for a player (normally at most one). */
  async listCurrentForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<SquadAvailabilityRow[]> {
    const result = await this.db.query<SquadAvailabilityRow>(
      `SELECT * FROM squad_availability
       WHERE club_id = $1 AND player_id = $2 AND status = 'current'
       ORDER BY effective_from DESC NULLS LAST, created_at DESC`,
      [clubId, playerId],
    );
    return result.rows;
  }

  /** Latest 'current' record a given source module has for a player. */
  async findCurrentForPlayerSource(
    clubId: string,
    playerId: string,
    sourceModule: string,
  ): Promise<SquadAvailabilityRow | null> {
    const result = await this.db.query<SquadAvailabilityRow>(
      `SELECT * FROM squad_availability
       WHERE club_id = $1 AND player_id = $2 AND status = 'current'
         AND source_module = $3
       ORDER BY effective_from DESC NULLS LAST, created_at DESC
       LIMIT 1`,
      [clubId, playerId, sourceModule],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Supersede only the records written by one source module.
   * Independent restrictions (an injury and a suspension) each keep
   * their own 'current' record, so one cannot erase the other.
   */
  async supersedeCurrentForPlayerSource(
    clubId: string,
    playerId: string,
    sourceModule: string,
  ): Promise<number> {
    const result = await this.db.query<{ id: string }>(
      `UPDATE squad_availability
       SET status = 'superseded', updated_at = now()
       WHERE club_id = $1 AND player_id = $2 AND status = 'current'
         AND source_module = $3
       RETURNING id`,
      [clubId, playerId, sourceModule],
    );
    return result.rows.length;
  }

  /** Mark every current record for a player as superseded. */
  async supersedeCurrentForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<number> {
    const result = await this.db.query<{ id: string }>(
      `UPDATE squad_availability
       SET status = 'superseded', updated_at = now()
       WHERE club_id = $1 AND player_id = $2 AND status = 'current'
       RETURNING id`,
      [clubId, playerId],
    );
    return result.rows.length;
  }

  async list(
    clubId: string,
    options: SquadAvailabilityListOptions,
  ): Promise<{ rows: SquadAvailabilityRow[]; total: number }> {
    const conditions = ["a.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("a.status = ?", options.status);
    }
    if (options.availabilityStatus) {
      add("a.availability_status = ?", options.availabilityStatus);
    }
    if (options.sourceModule) {
      add("a.source_module = ?", options.sourceModule);
    }
    if (options.playerId) {
      add("a.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SquadAvailabilityRow>(
        `SELECT a.*, p.full_name AS player_name
         FROM squad_availability a
         LEFT JOIN squad_players p
               ON p.club_id = a.club_id AND p.id = a.player_id
         WHERE ${where}
         ORDER BY a.effective_from DESC NULLS LAST, a.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_availability a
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
    availabilityId: string,
    fields: {
      availabilityStatus?: string;
      sourceModule?: string;
      effectiveFrom?: string | null;
      status?: string;
    },
  ): Promise<SquadAvailabilityRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, availabilityId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.availabilityStatus !== undefined) {
      push("availability_status", fields.availabilityStatus);
    }
    if (fields.sourceModule !== undefined) {
      push("source_module", fields.sourceModule);
    }
    if (fields.effectiveFrom !== undefined) {
      push("effective_from", fields.effectiveFrom);
      sets[sets.length - 1] = sets[sets.length - 1]! + "::date";
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, availabilityId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SquadAvailabilityRow>(
      `UPDATE squad_availability
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
