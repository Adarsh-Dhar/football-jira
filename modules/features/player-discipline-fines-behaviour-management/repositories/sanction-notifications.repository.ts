import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SanctionNotificationsRow {
  id: string;
  club_id: string;
  sanction_id: string;
  sent_at: string | null;
  channel: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SanctionNotificationsListOptions {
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

export function toSanctionNotifications(row: SanctionNotificationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    sanctionId: row.sanction_id ?? undefined,
    sentAt: iso(row.sent_at) ?? undefined,
    channel: row.channel ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SanctionNotifications = ReturnType<typeof toSanctionNotifications>;

export class SanctionNotificationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    sanctionId: string;
    sentAt?: string;
    channel?: string;
  }): Promise<SanctionNotificationsRow> {
    const result = await this.db.query<SanctionNotificationsRow>(
      `INSERT INTO disc_sanction_notifications
         (club_id, sanction_id, sent_at, channel)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.sanctionId,
        input.sentAt,
        input.channel,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create sanction-notifications record");
    }
    return row;
  }

  async findById(
    clubId: string,
    sanction_notificationsId: string,
  ): Promise<SanctionNotificationsRow | null> {
    const result = await this.db.query<SanctionNotificationsRow>(
      `SELECT * FROM disc_sanction_notifications
       WHERE club_id = $1 AND id = $2`,
      [clubId, sanction_notificationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SanctionNotificationsListOptions,
  ): Promise<{ rows: SanctionNotificationsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SanctionNotificationsRow>(
        `SELECT r.* FROM disc_sanction_notifications r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM disc_sanction_notifications r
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
    sanction_notificationsId: string,
    fields: {
      sanctionId?: string;
      sentAt?: string;
      channel?: string;
    },
  ): Promise<SanctionNotificationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, sanction_notificationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.sanctionId !== undefined) {
      push("sanction_id", fields.sanctionId);
    }
    if (fields.sentAt !== undefined) {
      push("sent_at", fields.sentAt);
    }
    if (fields.channel !== undefined) {
      push("channel", fields.channel);
    }

    if (sets.length === 0) {
      return this.findById(clubId, sanction_notificationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SanctionNotificationsRow>(
      `UPDATE disc_sanction_notifications
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
