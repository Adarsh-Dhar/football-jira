import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TransferWindowRow {
  id: string;
  club_id: string;
  title: string;
  opens_on: string | null;
  closes_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TransferWindowListOptions {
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

function optIso(value: string | Date | null | undefined): string | undefined {
  return iso(value) ?? undefined;
}

export function toTransferWindow(row: TransferWindowRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    opensOn: optIso(row.opens_on),
    closesOn: optIso(row.closes_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TransferWindow = ReturnType<typeof toTransferWindow>;

export class TransferWindowRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    opensOn?: string;
    closesOn?: string;
  }): Promise<TransferWindowRow> {
    const result = await this.db.query<TransferWindowRow>(
      `INSERT INTO ctr_transfer_windows
         (club_id, title, opens_on, closes_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.opensOn ?? null,
        input.closesOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create transferwindow");
    }
    return row;
  }

  async findById(
    clubId: string,
    transferWindowId: string,
  ): Promise<TransferWindowRow | null> {
    const result = await this.db.query<TransferWindowRow>(
      `SELECT * FROM ctr_transfer_windows
       WHERE club_id = $1 AND id = $2`,
      [clubId, transferWindowId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TransferWindowListOptions,
  ): Promise<{ rows: TransferWindowRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TransferWindowRow>(
        `SELECT r.* FROM ctr_transfer_windows r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_transfer_windows r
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
    transferWindowId: string,
    fields: {
      title?: string;
      opensOn?: string;
      closesOn?: string;
      status?: string;
    },
  ): Promise<TransferWindowRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, transferWindowId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.opensOn !== undefined) {
      push("opens_on", fields.opensOn);
    }
    if (fields.closesOn !== undefined) {
      push("closes_on", fields.closesOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, transferWindowId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TransferWindowRow>(
      `UPDATE ctr_transfer_windows
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
