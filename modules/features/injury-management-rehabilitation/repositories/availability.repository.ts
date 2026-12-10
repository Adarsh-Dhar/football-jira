import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AvailabilityRow {
  id: string;
  club_id: string;
  player_id: string;
  availability_status: string;
  effective_from: string | Date | null;
  expected_return_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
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

export function toAvailability(row: AvailabilityRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    availabilityStatus: row.availability_status,
    effectiveFrom: isoDate(row.effective_from),
    expectedReturnOn: isoDate(row.expected_return_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Availability = ReturnType<typeof toAvailability>;

export interface AvailabilityListOptions {
    status?: string;
    playerId?: string;
    page: number;
    limit: number;
}

export class AvailabilityRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    availabilityStatus: string;
    effectiveFrom?: string | Date | null;
    expectedReturnOn?: string | Date | null;
  }): Promise<AvailabilityRow> {
    const result = await this.db.query<AvailabilityRow>(
      `INSERT INTO injury_availability
         (club_id, player_id, availability_status, effective_from, expected_return_on)
       VALUES ($1, $2, $3, $4::date, $5::date)
       RETURNING *`,
      [
input.clubId,
      input.playerId,
      input.availabilityStatus,
      input.effectiveFrom,
      input.expectedReturnOn
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create availability");
    }
    return row;
  }

  async findById(
    clubId: string,
    availabilityId: string,
  ): Promise<AvailabilityRow | null> {
    const result = await this.db.query<AvailabilityRow>(
      `SELECT * FROM injury_availability
       WHERE club_id = $1 AND id = $2`,
      [clubId, availabilityId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AvailabilityListOptions,
  ): Promise<{ rows: AvailabilityRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.playerId) {
      params.push(options.playerId);
      conditions.push(`x.player_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AvailabilityRow>(
        `SELECT x.* FROM injury_availability x
         WHERE ${where}
         ORDER BY x.effective_from DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_availability x
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /**
   * Mark every `current` availability row for a player as
   * `superseded`. Called by the service before inserting a
   * new current record so only one current row exists per
   * player.
   */
  async supersedeCurrentForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<number> {
    const result = await this.db.query<{ id: string }>(
      `UPDATE injury_availability
       SET status = 'superseded',
           updated_at = $3
       WHERE club_id = $1 AND player_id = $2 AND status = 'current'
       RETURNING id`,
      [clubId, playerId, new Date().toISOString()],
    );
    return result.rows.length;
  }

  async update(
    clubId: string,
    availabilityId: string,
    fields: {
    playerId?: string | null;
    availabilityStatus?: string | null;
    effectiveFrom?: string | Date | null;
    expectedReturnOn?: string | Date | null;
    status?: string | null;
    },
  ): Promise<AvailabilityRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, availabilityId];

    if (fields.playerId !== undefined) {
      params.push(fields.playerId);
      sets.push(`player_id = $${params.length}`);
    }
    if (fields.availabilityStatus !== undefined) {
      params.push(fields.availabilityStatus);
      sets.push(`availability_status = $${params.length}`);
    }
    if (fields.effectiveFrom !== undefined) {
      params.push(fields.effectiveFrom);
      sets.push(`effective_from = $${params.length}::date`);
    }
    if (fields.expectedReturnOn !== undefined) {
      params.push(fields.expectedReturnOn);
      sets.push(`expected_return_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, availabilityId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AvailabilityRow>(
      `UPDATE injury_availability
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
