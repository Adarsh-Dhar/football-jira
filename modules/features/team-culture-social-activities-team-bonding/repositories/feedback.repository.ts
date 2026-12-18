import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface FeedbackRow {
  id: string;
  club_id: string;
  event_id: string;
  rating: number | null;
  comments: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  event_name?: string | null;
}

export interface FeedbackListOptions {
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

export function toFeedback(row: FeedbackRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    eventId: row.event_id ?? undefined,
    eventName: row.event_name ?? undefined,
    rating: row.rating == null ? undefined : Number(row.rating),
    comments: row.comments ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Feedback = ReturnType<typeof toFeedback>;

export class FeedbackRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    eventId: string;
    rating?: number;
    comments?: string;
  }): Promise<FeedbackRow> {
    const result = await this.db.query<FeedbackRow>(
      `INSERT INTO culture_feedback
         (club_id, event_id, rating, comments)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.eventId,
        input.rating,
        input.comments,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create feedback record");
    }
    return row;
  }

  async findById(
    clubId: string,
    feedbackId: string,
  ): Promise<FeedbackRow | null> {
    const result = await this.db.query<FeedbackRow>(
      `SELECT r.*, e.title AS event_name
       FROM culture_feedback r
       LEFT JOIN culture_events e
             ON e.club_id = r.club_id AND e.id = r.event_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, feedbackId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: FeedbackListOptions,
  ): Promise<{ rows: FeedbackRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<FeedbackRow>(
        `SELECT r.*, e.title AS event_name
         FROM culture_feedback r
         LEFT JOIN culture_events e
               ON e.club_id = r.club_id AND e.id = r.event_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_feedback r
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
    feedbackId: string,
    fields: {
      eventId?: string;
      rating?: number;
      comments?: string;
    },
  ): Promise<FeedbackRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, feedbackId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.rating !== undefined) {
      push("rating", fields.rating);
    }
    if (fields.comments !== undefined) {
      push("comments", fields.comments);
    }

    if (sets.length === 0) {
      return this.findById(clubId, feedbackId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<FeedbackRow>(
      `UPDATE culture_feedback
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
