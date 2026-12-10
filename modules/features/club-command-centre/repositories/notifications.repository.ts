import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface NotificationRow {
  id: string;
  club_id: string;
  title: string;
  body: string | null;
  recipient_id: string | null;
  severity: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toNotification(row: NotificationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    body: row.body ?? undefined,
    recipientId: row.recipient_id ?? undefined,
    severity: row.severity ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Notification = ReturnType<typeof toNotification>;

export interface NotificationListOptions {
  status?: string;
  severity?: string;
  recipientId?: string;
  page: number;
  pageSize: number;
}

export class NotificationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    body?: string;
    recipientId?: string;
    severity?: string;
  }): Promise<NotificationRow> {
    const result = await this.db.query<NotificationRow>(
      `INSERT INTO cmd_notifications
         (club_id, title, body, recipient_id, severity)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.body ?? null,
        input.recipientId ?? null,
        input.severity ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create notification");
    }
    return row;
  }

  async findById(
    clubId: string,
    notificationId: string,
  ): Promise<NotificationRow | null> {
    const result = await this.db.query<NotificationRow>(
      `SELECT * FROM cmd_notifications
       WHERE club_id = $1 AND id = $2`,
      [clubId, notificationId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: NotificationListOptions,
  ): Promise<{ rows: NotificationRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.severity) {
      add("severity = ?", options.severity);
    }
    if (options.recipientId) {
      add("recipient_id = ?", options.recipientId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.pageSize;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<NotificationRow>(
        `SELECT * FROM cmd_notifications
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.pageSize, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cmd_notifications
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
    notificationId: string,
    fields: {
      title?: string;
      body?: string | null;
      recipientId?: string | null;
      severity?: string | null;
      status?: string;
    },
  ): Promise<NotificationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, notificationId];

    const columns: Record<string, string> = {
      title: "title",
      body: "body",
      recipientId: "recipient_id",
      severity: "severity",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, notificationId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<NotificationRow>(
      `UPDATE cmd_notifications
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
