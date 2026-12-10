import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface EscalationsRow {
  id: string;
  club_id: string;
  title: string;
  raised_by_id: string | null;
  owner_id: string | null;
  severity: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EscalationsListOptions {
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

export function toEscalations(row: EscalationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    raisedById: row.raised_by_id ?? undefined,
    ownerId: row.owner_id ?? undefined,
    severity: row.severity ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Escalations = ReturnType<typeof toEscalations>;

export class EscalationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    raisedById?: string;
    ownerId?: string;
    severity?: string;
  }): Promise<EscalationsRow> {
    const result = await this.db.query<EscalationsRow>(
      `INSERT INTO comms_escalations
         (club_id, title, raised_by_id, owner_id, severity)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.raisedById,
        input.ownerId,
        input.severity,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create escalations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    escalationsId: string,
  ): Promise<EscalationsRow | null> {
    const result = await this.db.query<EscalationsRow>(
      `SELECT * FROM comms_escalations
       WHERE club_id = $1 AND id = $2`,
      [clubId, escalationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EscalationsListOptions,
  ): Promise<{ rows: EscalationsRow[]; total: number }> {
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
      this.db.query<EscalationsRow>(
        `SELECT r.* FROM comms_escalations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comms_escalations r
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
    escalationsId: string,
    fields: {
      title?: string;
      raisedById?: string;
      ownerId?: string;
      severity?: string;
      status?: string;
    },
  ): Promise<EscalationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, escalationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.raisedById !== undefined) {
      push("raised_by_id", fields.raisedById);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.severity !== undefined) {
      push("severity", fields.severity);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, escalationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<EscalationsRow>(
      `UPDATE comms_escalations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
