import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface LaundryBatchesRow {
  id: string;
  club_id: string;
  label: string;
  received_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface LaundryBatchesListOptions {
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

export function toLaundryBatches(row: LaundryBatchesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    label: row.label ?? undefined,
    receivedOn: row.received_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type LaundryBatches = ReturnType<typeof toLaundryBatches>;

export class LaundryBatchesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    label: string;
    receivedOn?: string;
  }): Promise<LaundryBatchesRow> {
    const result = await this.db.query<LaundryBatchesRow>(
      `INSERT INTO kit_laundry_batches
         (club_id, label, received_on)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.label,
        input.receivedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create laundry-batches record");
    }
    return row;
  }

  async findById(
    clubId: string,
    laundry_batchesId: string,
  ): Promise<LaundryBatchesRow | null> {
    const result = await this.db.query<LaundryBatchesRow>(
      `SELECT * FROM kit_laundry_batches
       WHERE club_id = $1 AND id = $2`,
      [clubId, laundry_batchesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: LaundryBatchesListOptions,
  ): Promise<{ rows: LaundryBatchesRow[]; total: number }> {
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
      this.db.query<LaundryBatchesRow>(
        `SELECT r.* FROM kit_laundry_batches r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_laundry_batches r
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
    laundry_batchesId: string,
    fields: {
      label?: string;
      receivedOn?: string;
      status?: string;
    },
  ): Promise<LaundryBatchesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, laundry_batchesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.label !== undefined) {
      push("label", fields.label);
    }
    if (fields.receivedOn !== undefined) {
      push("received_on", fields.receivedOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, laundry_batchesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<LaundryBatchesRow>(
      `UPDATE kit_laundry_batches
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
