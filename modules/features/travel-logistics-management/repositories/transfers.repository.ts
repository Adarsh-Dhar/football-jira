import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TransfersRow {
  id: string;
  club_id: string;
  trip_id: string;
  pickup_at: string | null;
  pickup_location: string | null;
  vehicle_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  trip_name?: string | null;
}

export interface TransfersListOptions {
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

export function toTransfers(row: TransfersRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    pickupAt: iso(row.pickup_at) ?? undefined,
    pickupLocation: row.pickup_location ?? undefined,
    vehicleRef: row.vehicle_ref ?? undefined,
    tripName: row.trip_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Transfers = ReturnType<typeof toTransfers>;

export class TransfersRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    pickupAt?: string;
    pickupLocation?: string;
    vehicleRef?: string;
  }): Promise<TransfersRow> {
    const result = await this.db.query<TransfersRow>(
      `INSERT INTO logi_transfers
         (club_id, trip_id, pickup_at, pickup_location, vehicle_ref)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.pickupAt,
        input.pickupLocation,
        input.vehicleRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create transfers record");
    }
    return row;
  }

  async findById(
    clubId: string,
    transfersId: string,
  ): Promise<TransfersRow | null> {
    const result = await this.db.query<TransfersRow>(
      `SELECT r.*, t.title AS trip_name
       FROM logi_transfers r
       LEFT JOIN logi_trips t
             ON t.club_id = r.club_id AND t.id = r.trip_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, transfersId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TransfersListOptions,
  ): Promise<{ rows: TransfersRow[]; total: number }> {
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
      this.db.query<TransfersRow>(
        `SELECT r.*, t.title AS trip_name
         FROM logi_transfers r
       LEFT JOIN logi_trips t
                      ON t.club_id = r.club_id AND t.id = r.trip_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_transfers r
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
    transfersId: string,
    fields: {
      tripId?: string;
      pickupAt?: string;
      pickupLocation?: string;
      vehicleRef?: string;
      status?: string;
    },
  ): Promise<TransfersRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, transfersId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.tripId !== undefined) {
      push("trip_id", fields.tripId);
    }
    if (fields.pickupAt !== undefined) {
      push("pickup_at", fields.pickupAt);
    }
    if (fields.pickupLocation !== undefined) {
      push("pickup_location", fields.pickupLocation);
    }
    if (fields.vehicleRef !== undefined) {
      push("vehicle_ref", fields.vehicleRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, transfersId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TransfersRow>(
      `UPDATE logi_transfers
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
