import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SuppliersRow {
  id: string;
  club_id: string;
  name: string;
  category: string | null;
  contact_name: string | null;
  contact_email: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SuppliersListOptions {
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

export function toSuppliers(row: SuppliersRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    category: row.category ?? undefined,
    contactName: row.contact_name ?? undefined,
    contactEmail: row.contact_email ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Suppliers = ReturnType<typeof toSuppliers>;

export class SuppliersRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    category?: string;
    contactName?: string;
    contactEmail?: string;
  }): Promise<SuppliersRow> {
    const result = await this.db.query<SuppliersRow>(
      `INSERT INTO fin_suppliers
         (club_id, name, category, contact_name, contact_email)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.category,
        input.contactName,
        input.contactEmail,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create suppliers record");
    }
    return row;
  }

  async findById(
    clubId: string,
    suppliersId: string,
  ): Promise<SuppliersRow | null> {
    const result = await this.db.query<SuppliersRow>(
      `SELECT * FROM fin_suppliers
       WHERE club_id = $1 AND id = $2`,
      [clubId, suppliersId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SuppliersListOptions,
  ): Promise<{ rows: SuppliersRow[]; total: number }> {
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
      this.db.query<SuppliersRow>(
        `SELECT r.* FROM fin_suppliers r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fin_suppliers r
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
    suppliersId: string,
    fields: {
      name?: string;
      category?: string;
      contactName?: string;
      contactEmail?: string;
      status?: string;
    },
  ): Promise<SuppliersRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, suppliersId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.contactName !== undefined) {
      push("contact_name", fields.contactName);
    }
    if (fields.contactEmail !== undefined) {
      push("contact_email", fields.contactEmail);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, suppliersId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SuppliersRow>(
      `UPDATE fin_suppliers
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
