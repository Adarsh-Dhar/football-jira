import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TrainingCoursesRow {
  id: string;
  club_id: string;
  title: string;
  audience: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TrainingCoursesListOptions {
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

export function toTrainingCourses(row: TrainingCoursesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    audience: row.audience ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingCourses = ReturnType<typeof toTrainingCourses>;

export class TrainingCoursesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    audience?: string;
    dueOn?: string;
  }): Promise<TrainingCoursesRow> {
    const result = await this.db.query<TrainingCoursesRow>(
      `INSERT INTO ethics_training_courses
         (club_id, title, audience, due_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.audience,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create training-courses record");
    }
    return row;
  }

  async findById(
    clubId: string,
    training_coursesId: string,
  ): Promise<TrainingCoursesRow | null> {
    const result = await this.db.query<TrainingCoursesRow>(
      `SELECT * FROM ethics_training_courses
       WHERE club_id = $1 AND id = $2`,
      [clubId, training_coursesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrainingCoursesListOptions,
  ): Promise<{ rows: TrainingCoursesRow[]; total: number }> {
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
      this.db.query<TrainingCoursesRow>(
        `SELECT r.* FROM ethics_training_courses r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_training_courses r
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
    training_coursesId: string,
    fields: {
      title?: string;
      audience?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<TrainingCoursesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, training_coursesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.audience !== undefined) {
      push("audience", fields.audience);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, training_coursesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TrainingCoursesRow>(
      `UPDATE ethics_training_courses
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
