import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface PartnersRow {
  id: string;
  club_id: string;
  name: string;
  partner_type: string | null;
  contact_name: string | null;
  contact_email: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface PartnersListOptions {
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

export function toPartners(row: PartnersRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    partnerType: row.partner_type ?? undefined,
    contactName: row.contact_name ?? undefined,
    contactEmail: row.contact_email ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Partners = ReturnType<typeof toPartners>;

export class PartnersRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    partnerType?: string;
    contactName?: string;
    contactEmail?: string;
  }): Promise<PartnersRow> {
    const result = await this.db.query<PartnersRow>(
      `INSERT INTO cevent_partners
         (club_id, name, partner_type, contact_name, contact_email)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.partnerType,
        input.contactName,
        input.contactEmail,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create partners record");
    }
    return row;
  }

  async findById(
    clubId: string,
    partnersId: string,
  ): Promise<PartnersRow | null> {
    const result = await this.db.query<PartnersRow>(
      `SELECT * FROM cevent_partners
       WHERE club_id = $1 AND id = $2`,
      [clubId, partnersId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: PartnersListOptions,
  ): Promise<{ rows: PartnersRow[]; total: number }> {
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
      this.db.query<PartnersRow>(
        `SELECT r.* FROM cevent_partners r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cevent_partners r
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
    partnersId: string,
    fields: {
      name?: string;
      partnerType?: string;
      contactName?: string;
      contactEmail?: string;
      status?: string;
    },
  ): Promise<PartnersRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, partnersId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.partnerType !== undefined) {
      push("partner_type", fields.partnerType);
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
      return this.findById(clubId, partnersId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<PartnersRow>(
      `UPDATE cevent_partners
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
