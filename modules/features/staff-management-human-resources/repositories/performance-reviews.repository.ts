import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface PerformanceReviewsRow {
  id: string;
  club_id: string;
  staff_id: string;
  review_on: string | null;
  summary_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface PerformanceReviewsListOptions {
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

export function toPerformanceReviews(row: PerformanceReviewsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    reviewOn: row.review_on ?? undefined,
    summaryRef: row.summary_ref ?? undefined,
    staffName: row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type PerformanceReviews = ReturnType<typeof toPerformanceReviews>;

export class PerformanceReviewsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    reviewOn?: string;
    summaryRef?: string;
  }): Promise<PerformanceReviewsRow> {
    const result = await this.db.query<PerformanceReviewsRow>(
      `INSERT INTO hr_performance_reviews
         (club_id, staff_id, review_on, summary_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.reviewOn,
        input.summaryRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create performance-reviews record");
    }
    return row;
  }

  async findById(
    clubId: string,
    performance_reviewsId: string,
  ): Promise<PerformanceReviewsRow | null> {
    const result = await this.db.query<PerformanceReviewsRow>(
      `SELECT r.*, s.full_name AS staff_name
       FROM hr_performance_reviews r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.staff_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, performance_reviewsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: PerformanceReviewsListOptions,
  ): Promise<{ rows: PerformanceReviewsRow[]; total: number }> {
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
      this.db.query<PerformanceReviewsRow>(
        `SELECT r.*, s.full_name AS staff_name
         FROM hr_performance_reviews r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.staff_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_performance_reviews r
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
    performance_reviewsId: string,
    fields: {
      staffId?: string;
      reviewOn?: string;
      summaryRef?: string;
      status?: string;
    },
  ): Promise<PerformanceReviewsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, performance_reviewsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.reviewOn !== undefined) {
      push("review_on", fields.reviewOn);
    }
    if (fields.summaryRef !== undefined) {
      push("summary_ref", fields.summaryRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, performance_reviewsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<PerformanceReviewsRow>(
      `UPDATE hr_performance_reviews
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
