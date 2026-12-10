import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RoomAllocationsRow {
  id: string;
  club_id: string;
  reservation_id: string;
  person_id: string;
  room_label: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RoomAllocationsListOptions {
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

export function toRoomAllocations(row: RoomAllocationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    reservationId: row.reservation_id ?? undefined,
    personId: row.person_id ?? undefined,
    roomLabel: row.room_label ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RoomAllocations = ReturnType<typeof toRoomAllocations>;

export class RoomAllocationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    reservationId: string;
    personId: string;
    roomLabel?: string;
  }): Promise<RoomAllocationsRow> {
    const result = await this.db.query<RoomAllocationsRow>(
      `INSERT INTO accom_room_allocations
         (club_id, reservation_id, person_id, room_label)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.reservationId,
        input.personId,
        input.roomLabel,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create room-allocations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    room_allocationsId: string,
  ): Promise<RoomAllocationsRow | null> {
    const result = await this.db.query<RoomAllocationsRow>(
      `SELECT * FROM accom_room_allocations
       WHERE club_id = $1 AND id = $2`,
      [clubId, room_allocationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RoomAllocationsListOptions,
  ): Promise<{ rows: RoomAllocationsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RoomAllocationsRow>(
        `SELECT r.* FROM accom_room_allocations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_room_allocations r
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
    room_allocationsId: string,
    fields: {
      reservationId?: string;
      personId?: string;
      roomLabel?: string;
    },
  ): Promise<RoomAllocationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, room_allocationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.reservationId !== undefined) {
      push("reservation_id", fields.reservationId);
    }
    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.roomLabel !== undefined) {
      push("room_label", fields.roomLabel);
    }

    if (sets.length === 0) {
      return this.findById(clubId, room_allocationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RoomAllocationsRow>(
      `UPDATE accom_room_allocations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
