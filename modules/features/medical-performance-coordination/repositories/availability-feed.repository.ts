import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AvailabilityFeedRow {
  id: string;
  club_id: string;
  player_id: string;
  availability_status: string;
  source_ref: string | null;
  received_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AvailabilityFeedListOptions {
  status?: string;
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

export function toAvailabilityFeedEntry(row: AvailabilityFeedRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    availabilityStatus: row.availability_status,
    sourceRef: row.source_ref ?? undefined,
    receivedAt: iso(row.received_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AvailabilityFeedEntry = ReturnType<
  typeof toAvailabilityFeedEntry
>;

export class AvailabilityFeedRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    availabilityStatus: string;
    sourceRef?: string;
    receivedAt?: string;
  }): Promise<AvailabilityFeedRow> {
    const result = await this.db.query<AvailabilityFeedRow>(
      `INSERT INTO medp_availability_feed
         (club_id, player_id, availability_status, source_ref, received_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.availabilityStatus,
        input.sourceRef ?? null,
        input.receivedAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create availability feed entry");
    }
    return row;
  }

  async findById(
    clubId: string,
    entryId: string,
  ): Promise<AvailabilityFeedRow | null> {
    const result = await this.db.query<AvailabilityFeedRow>(
      `SELECT * FROM medp_availability_feed
       WHERE club_id = $1 AND id = $2`,
      [clubId, entryId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AvailabilityFeedListOptions,
  ): Promise<{ rows: AvailabilityFeedRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.playerId) {
      add("player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AvailabilityFeedRow>(
        `SELECT * FROM medp_availability_feed
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_availability_feed
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /** Latest feed entry per player, regardless of review state. */
  async latestForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<AvailabilityFeedRow | null> {
    const result = await this.db.query<AvailabilityFeedRow>(
      `SELECT * FROM medp_availability_feed
       WHERE club_id = $1 AND player_id = $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async update(
    clubId: string,
    entryId: string,
    fields: {
      availabilityStatus?: string;
      sourceRef?: string | null;
      receivedAt?: string | null;
      status?: string;
    },
  ): Promise<AvailabilityFeedRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, entryId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.availabilityStatus !== undefined) {
      push("availability_status", fields.availabilityStatus);
    }
    if (fields.sourceRef !== undefined) {
      push("source_ref", fields.sourceRef);
    }
    if (fields.receivedAt !== undefined) {
      push("received_at", fields.receivedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, entryId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AvailabilityFeedRow>(
      `UPDATE medp_availability_feed
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
