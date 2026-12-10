import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AppearancesRow {
  id: string;
  club_id: string;
  event_id: string | null;
  player_id: string;
  commitment_type: string;
  starts_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AppearancesListOptions {
  status?: string;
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

export function toAppearances(row: AppearancesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    playerId: row.player_id ?? undefined,
    commitmentType: row.commitment_type ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Appearances = ReturnType<typeof toAppearances>;

export class AppearancesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId?: string;
    playerId: string;
    commitmentType: string;
    startsAt?: string;
  }): Promise<AppearancesRow> {
    const result = await this.db.query<AppearancesRow>(
      `INSERT INTO cevent_appearances
         (club_id, event_id, player_id, commitment_type, starts_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.playerId,
        input.commitmentType,
        input.startsAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create appearances record");
    }
    return row;
  }

  async findById(
    clubId: string,
    appearancesId: string,
  ): Promise<AppearancesRow | null> {
    const result = await this.db.query<AppearancesRow>(
      `SELECT * FROM cevent_appearances
       WHERE club_id = $1 AND id = $2`,
      [clubId, appearancesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AppearancesListOptions,
  ): Promise<{ rows: AppearancesRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];
    if (options.status !== undefined) {
      conditions.push(`r.status = $${params.length + 1}`);
      params.push(options.status);
    }
    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AppearancesRow>(
        `SELECT r.* FROM cevent_appearances r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_appearances r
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
    appearancesId: string,
    fields: {
      eventId?: string;
      playerId?: string;
      commitmentType?: string;
      startsAt?: string;
      status?: string;
    },
  ): Promise<AppearancesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, appearancesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.commitmentType !== undefined) {
      push("commitment_type", fields.commitmentType);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, appearancesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AppearancesRow>(
      `UPDATE cevent_appearances
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
