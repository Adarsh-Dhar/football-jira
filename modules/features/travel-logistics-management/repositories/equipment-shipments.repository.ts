import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface EquipmentShipmentsRow {
  id: string;
  club_id: string;
  trip_id: string;
  description: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  trip_name?: string | null;
}

export interface EquipmentShipmentsListOptions {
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

export function toEquipmentShipments(row: EquipmentShipmentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    tripId: row.trip_id ?? undefined,
    description: row.description ?? undefined,
    tripName: row.trip_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EquipmentShipments = ReturnType<typeof toEquipmentShipments>;

export class EquipmentShipmentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    tripId: string;
    description: string;
  }): Promise<EquipmentShipmentsRow> {
    const result = await this.db.query<EquipmentShipmentsRow>(
      `INSERT INTO logi_equipment_shipments
         (club_id, trip_id, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.tripId,
        input.description,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create equipment-shipments record");
    }
    return row;
  }

  async findById(
    clubId: string,
    equipment_shipmentsId: string,
  ): Promise<EquipmentShipmentsRow | null> {
    const result = await this.db.query<EquipmentShipmentsRow>(
      `SELECT r.*, t.title AS trip_name
       FROM logi_equipment_shipments r
       LEFT JOIN logi_trips t
             ON t.club_id = r.club_id AND t.id = r.trip_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, equipment_shipmentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EquipmentShipmentsListOptions,
  ): Promise<{ rows: EquipmentShipmentsRow[]; total: number }> {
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
      this.db.query<EquipmentShipmentsRow>(
        `SELECT r.*, t.title AS trip_name
         FROM logi_equipment_shipments r
       LEFT JOIN logi_trips t
                      ON t.club_id = r.club_id AND t.id = r.trip_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM logi_equipment_shipments r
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
    equipment_shipmentsId: string,
    fields: {
      tripId?: string;
      description?: string;
      status?: string;
    },
  ): Promise<EquipmentShipmentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, equipment_shipmentsId];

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
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, equipment_shipmentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<EquipmentShipmentsRow>(
      `UPDATE logi_equipment_shipments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
