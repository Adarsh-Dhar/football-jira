import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ContractorsRow {
  id: string;
  club_id: string;
  name: string;
  trade: string | null;
  contact_name: string | null;
  contact_email: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ContractorsListOptions {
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

export function toContractors(row: ContractorsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    trade: row.trade ?? undefined,
    contactName: row.contact_name ?? undefined,
    contactEmail: row.contact_email ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Contractors = ReturnType<typeof toContractors>;

export class ContractorsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    trade?: string;
    contactName?: string;
    contactEmail?: string;
  }): Promise<ContractorsRow> {
    const result = await this.db.query<ContractorsRow>(
      `INSERT INTO fac_contractors
         (club_id, name, trade, contact_name, contact_email)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.trade,
        input.contactName,
        input.contactEmail,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create contractors record");
    }
    return row;
  }

  async findById(
    clubId: string,
    contractorsId: string,
  ): Promise<ContractorsRow | null> {
    const result = await this.db.query<ContractorsRow>(
      `SELECT * FROM fac_contractors
       WHERE club_id = $1 AND id = $2`,
      [clubId, contractorsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ContractorsListOptions,
  ): Promise<{ rows: ContractorsRow[]; total: number }> {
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
      this.db.query<ContractorsRow>(
        `SELECT r.* FROM fac_contractors r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM fac_contractors r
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
    contractorsId: string,
    fields: {
      name?: string;
      trade?: string;
      contactName?: string;
      contactEmail?: string;
      status?: string;
    },
  ): Promise<ContractorsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, contractorsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.trade !== undefined) {
      push("trade", fields.trade);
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
      return this.findById(clubId, contractorsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ContractorsRow>(
      `UPDATE fac_contractors
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
