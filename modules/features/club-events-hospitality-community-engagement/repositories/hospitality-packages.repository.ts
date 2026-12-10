import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface HospitalityPackagesRow {
  id: string;
  club_id: string;
  name: string;
  description: string | null;
  capacity: number | null;
  price: number | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface HospitalityPackagesListOptions {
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

export function toHospitalityPackages(row: HospitalityPackagesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    description: row.description ?? undefined,
    capacity: row.capacity == null ? undefined : Number(row.capacity),
    price: row.price == null ? undefined : Number(row.price),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type HospitalityPackages = ReturnType<typeof toHospitalityPackages>;

export class HospitalityPackagesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    description?: string;
    capacity?: number;
    price?: number;
  }): Promise<HospitalityPackagesRow> {
    const result = await this.db.query<HospitalityPackagesRow>(
      `INSERT INTO cevent_hospitality_packages
         (club_id, name, description, capacity, price)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.description,
        input.capacity,
        input.price,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create hospitality-packages record");
    }
    return row;
  }

  async findById(
    clubId: string,
    hospitality_packagesId: string,
  ): Promise<HospitalityPackagesRow | null> {
    const result = await this.db.query<HospitalityPackagesRow>(
      `SELECT * FROM cevent_hospitality_packages
       WHERE club_id = $1 AND id = $2`,
      [clubId, hospitality_packagesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: HospitalityPackagesListOptions,
  ): Promise<{ rows: HospitalityPackagesRow[]; total: number }> {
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
      this.db.query<HospitalityPackagesRow>(
        `SELECT r.* FROM cevent_hospitality_packages r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_hospitality_packages r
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
    hospitality_packagesId: string,
    fields: {
      name?: string;
      description?: string;
      capacity?: number;
      price?: number;
      status?: string;
    },
  ): Promise<HospitalityPackagesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, hospitality_packagesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.capacity !== undefined) {
      push("capacity", fields.capacity);
    }
    if (fields.price !== undefined) {
      push("price", fields.price);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, hospitality_packagesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<HospitalityPackagesRow>(
      `UPDATE cevent_hospitality_packages
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
