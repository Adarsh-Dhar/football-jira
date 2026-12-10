import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface EmergencyContactRow {
  id: string;
  club_id: string;
  player_id: string;
  contact_name: string;
  relationship: string | null;
  phone: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EmergencyContactListOptions {
  playerId?: string;
  search?: string;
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

export function toEmergencyContact(row: EmergencyContactRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    contactName: row.contact_name,
    relationship: row.relationship ?? undefined,
    phone: row.phone ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EmergencyContact = ReturnType<typeof toEmergencyContact>;

export class EmergencyContactRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    contactName: string;
    relationship?: string;
    phone?: string;
  }): Promise<EmergencyContactRow> {
    const result = await this.db.query<EmergencyContactRow>(
      `INSERT INTO squad_emergency_contacts
         (club_id, player_id, contact_name, relationship, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.contactName,
        input.relationship ?? null,
        input.phone ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create emergency contact");
    }
    return row;
  }

  async findById(
    clubId: string,
    contactId: string,
  ): Promise<EmergencyContactRow | null> {
    const result = await this.db.query<EmergencyContactRow>(
      `SELECT * FROM squad_emergency_contacts
       WHERE club_id = $1 AND id = $2`,
      [clubId, contactId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EmergencyContactListOptions,
  ): Promise<{ rows: EmergencyContactRow[]; total: number }> {
    const conditions = ["e.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("e.player_id = ?", options.playerId);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`e.contact_name ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<EmergencyContactRow>(
        `SELECT e.* FROM squad_emergency_contacts e
         WHERE ${where}
         ORDER BY e.contact_name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_emergency_contacts e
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
    contactId: string,
    fields: {
      contactName?: string;
      relationship?: string | null;
      phone?: string | null;
    },
  ): Promise<EmergencyContactRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, contactId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.contactName !== undefined) {
      push("contact_name", fields.contactName);
    }
    if (fields.relationship !== undefined) {
      push("relationship", fields.relationship);
    }
    if (fields.phone !== undefined) {
      push("phone", fields.phone);
    }

    if (sets.length === 0) {
      return this.findById(clubId, contactId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<EmergencyContactRow>(
      `UPDATE squad_emergency_contacts
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
