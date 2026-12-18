import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AcknowledgementsRow {
  id: string;
  club_id: string;
  title: string;
  subject_id: string | null;
  user_id: string | null;
  acknowledged_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  announcement_name?: string | null;
  staff_name?: string | null;
}

export interface AcknowledgementsListOptions {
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

export function toAcknowledgements(row: AcknowledgementsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    subjectId: row.subject_id ?? undefined,
    userId: row.user_id ?? undefined,
    acknowledgedAt: iso(row.acknowledged_at) ?? undefined,
    announcementName: row.announcement_name ?? undefined,
    staffName: row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Acknowledgements = ReturnType<typeof toAcknowledgements>;

export class AcknowledgementsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    subjectId?: string;
    userId?: string;
    acknowledgedAt?: string;
  }): Promise<AcknowledgementsRow> {
    const result = await this.db.query<AcknowledgementsRow>(
      `INSERT INTO comms_acknowledgements
         (club_id, title, subject_id, user_id, acknowledged_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.subjectId,
        input.userId,
        input.acknowledgedAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create acknowledgements record");
    }
    return row;
  }

  async findById(
    clubId: string,
    acknowledgementsId: string,
  ): Promise<AcknowledgementsRow | null> {
    const result = await this.db.query<AcknowledgementsRow>(
      `SELECT r.*, a.title AS announcement_name, s.full_name AS staff_name
       FROM comms_acknowledgements r
       LEFT JOIN comms_announcements a
             ON a.club_id = r.club_id AND a.id = r.subject_id
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.user_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, acknowledgementsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AcknowledgementsListOptions,
  ): Promise<{ rows: AcknowledgementsRow[]; total: number }> {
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
      this.db.query<AcknowledgementsRow>(
        `SELECT r.*, a.title AS announcement_name, s.full_name AS staff_name
         FROM comms_acknowledgements r
       LEFT JOIN comms_announcements a
                      ON a.club_id = r.club_id AND a.id = r.subject_id
                LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.user_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comms_acknowledgements r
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
    acknowledgementsId: string,
    fields: {
      title?: string;
      subjectId?: string;
      userId?: string;
      acknowledgedAt?: string;
      status?: string;
    },
  ): Promise<AcknowledgementsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, acknowledgementsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.subjectId !== undefined) {
      push("subject_id", fields.subjectId);
    }
    if (fields.userId !== undefined) {
      push("user_id", fields.userId);
    }
    if (fields.acknowledgedAt !== undefined) {
      push("acknowledged_at", fields.acknowledgedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, acknowledgementsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AcknowledgementsRow>(
      `UPDATE comms_acknowledgements
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
