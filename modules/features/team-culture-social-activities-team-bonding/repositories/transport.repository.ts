import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TransportRow {
  id: string;
  club_id: string;
  event_id: string;
  transport_ref: string | null;
  pickup_at: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TransportListOptions {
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

export function toTransport(row: TransportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    transportRef: row.transport_ref ?? undefined,
    pickupAt: iso(row.pickup_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Transport = ReturnType<typeof toTransport>;

export class TransportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    transportRef?: string;
    pickupAt?: string;
  }): Promise<TransportRow> {
    const result = await this.db.query<TransportRow>(
      `INSERT INTO culture_transport
         (club_id, event_id, transport_ref, pickup_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.transportRef,
        input.pickupAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create transport record");
    }
    return row;
  }

  async findById(
    clubId: string,
    transportId: string,
  ): Promise<TransportRow | null> {
    const result = await this.db.query<TransportRow>(
      `SELECT * FROM culture_transport
       WHERE club_id = $1 AND id = $2`,
      [clubId, transportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TransportListOptions,
  ): Promise<{ rows: TransportRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TransportRow>(
        `SELECT r.* FROM culture_transport r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_transport r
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
    transportId: string,
    fields: {
      eventId?: string;
      transportRef?: string;
      pickupAt?: string;
    },
  ): Promise<TransportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, transportId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.transportRef !== undefined) {
      push("transport_ref", fields.transportRef);
    }
    if (fields.pickupAt !== undefined) {
      push("pickup_at", fields.pickupAt);
    }

    if (sets.length === 0) {
      return this.findById(clubId, transportId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TransportRow>(
      `UPDATE culture_transport
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
