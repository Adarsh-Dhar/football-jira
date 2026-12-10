import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReviewsRow {
  id: string;
  club_id: string;
  title: string;
  season_id: string | null;
  review_type: string | null;
  findings: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ReviewsListOptions {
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

export function toReviews(row: ReviewsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    seasonId: row.season_id ?? undefined,
    reviewType: row.review_type ?? undefined,
    findings: row.findings ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Reviews = ReturnType<typeof toReviews>;

export class ReviewsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    seasonId?: string;
    reviewType?: string;
    findings?: string;
  }): Promise<ReviewsRow> {
    const result = await this.db.query<ReviewsRow>(
      `INSERT INTO season_reviews
         (club_id, title, season_id, review_type, findings)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.seasonId,
        input.reviewType,
        input.findings,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create reviews record");
    }
    return row;
  }

  async findById(
    clubId: string,
    reviewsId: string,
  ): Promise<ReviewsRow | null> {
    const result = await this.db.query<ReviewsRow>(
      `SELECT * FROM season_reviews
       WHERE club_id = $1 AND id = $2`,
      [clubId, reviewsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReviewsListOptions,
  ): Promise<{ rows: ReviewsRow[]; total: number }> {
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
      this.db.query<ReviewsRow>(
        `SELECT r.* FROM season_reviews r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM season_reviews r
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
    reviewsId: string,
    fields: {
      title?: string;
      seasonId?: string;
      reviewType?: string;
      findings?: string;
      status?: string;
    },
  ): Promise<ReviewsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, reviewsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.seasonId !== undefined) {
      push("season_id", fields.seasonId);
    }
    if (fields.reviewType !== undefined) {
      push("review_type", fields.reviewType);
    }
    if (fields.findings !== undefined) {
      push("findings", fields.findings);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, reviewsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ReviewsRow>(
      `UPDATE season_reviews
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
