import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DisruptionsRow {
  id: string;
  club_id: string;
  trip_id: string;
  description: string;
  reported_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  trip_name?: string | null;
}

export interface DisruptionsListOptions {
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

export function toDisruptions(row: DisruptionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    description: row.description ?? undefined,
    reportedAt: iso(row.reported_at) ?? undefined,
    tripName: row.trip_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Disruptions = ReturnType<typeof toDisruptions>;

export class DisruptionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    description: string;
    reportedAt?: string;
  }): Promise<DisruptionsRow> {
    const result = await this.db.query<DisruptionsRow>(
      `INSERT INTO logi_disruptions
         (club_id, trip_id, description, reported_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.description,
        input.reportedAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create disruptions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    disruptionsId: string,
  ): Promise<DisruptionsRow | null> {
    const result = await this.db.query<DisruptionsRow>(
      `SELECT r.*, t.title AS trip_name
       FROM logi_disruptions r
       LEFT JOIN logi_trips t
             ON t.club_id = r.club_id AND t.id = r.trip_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, disruptionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DisruptionsListOptions,
  ): Promise<{ rows: DisruptionsRow[]; total: number }> {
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
      this.db.query<DisruptionsRow>(
        `SELECT r.*, t.title AS trip_name
         FROM logi_disruptions r
       LEFT JOIN logi_trips t
                      ON t.club_id = r.club_id AND t.id = r.trip_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_disruptions r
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
    disruptionsId: string,
    fields: {
      tripId?: string;
      description?: string;
      reportedAt?: string;
      status?: string;
    },
  ): Promise<DisruptionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, disruptionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.reportedAt !== undefined) {
      push("reported_at", fields.reportedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, disruptionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DisruptionsRow>(
      `UPDATE logi_disruptions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
