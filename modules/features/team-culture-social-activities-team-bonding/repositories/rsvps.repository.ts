import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RsvpsRow {
  id: string;
  club_id: string;
  event_id: string;
  person_id: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RsvpsListOptions {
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

export function toRsvps(row: RsvpsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    personId: row.person_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Rsvps = ReturnType<typeof toRsvps>;

export class RsvpsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    personId: string;
  }): Promise<RsvpsRow> {
    const result = await this.db.query<RsvpsRow>(
      `INSERT INTO culture_rsvps
         (club_id, event_id, person_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.personId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create rsvps record");
    }
    return row;
  }

  async findById(
    clubId: string,
    rsvpsId: string,
  ): Promise<RsvpsRow | null> {
    const result = await this.db.query<RsvpsRow>(
      `SELECT * FROM culture_rsvps
       WHERE club_id = $1 AND id = $2`,
      [clubId, rsvpsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RsvpsListOptions,
  ): Promise<{ rows: RsvpsRow[]; total: number }> {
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
      this.db.query<RsvpsRow>(
        `SELECT r.* FROM culture_rsvps r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_rsvps r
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
    rsvpsId: string,
    fields: {
      eventId?: string;
      personId?: string;
      status?: string;
    },
  ): Promise<RsvpsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, rsvpsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, rsvpsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RsvpsRow>(
      `UPDATE culture_rsvps
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
