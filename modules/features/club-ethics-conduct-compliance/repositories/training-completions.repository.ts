import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TrainingCompletionsRow {
  id: string;
  club_id: string;
  course_id: string;
  person_id: string;
  completed_on: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TrainingCompletionsListOptions {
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

export function toTrainingCompletions(row: TrainingCompletionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    courseId: row.course_id ?? undefined,
    personId: row.person_id ?? undefined,
    completedOn: row.completed_on ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingCompletions = ReturnType<typeof toTrainingCompletions>;

export class TrainingCompletionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    courseId: string;
    personId: string;
    completedOn?: string;
  }): Promise<TrainingCompletionsRow> {
    const result = await this.db.query<TrainingCompletionsRow>(
      `INSERT INTO ethics_training_completions
         (club_id, course_id, person_id, completed_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.courseId,
        input.personId,
        input.completedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create training-completions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    training_completionsId: string,
  ): Promise<TrainingCompletionsRow | null> {
    const result = await this.db.query<TrainingCompletionsRow>(
      `SELECT * FROM ethics_training_completions
       WHERE club_id = $1 AND id = $2`,
      [clubId, training_completionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrainingCompletionsListOptions,
  ): Promise<{ rows: TrainingCompletionsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrainingCompletionsRow>(
        `SELECT r.* FROM ethics_training_completions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_training_completions r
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
    training_completionsId: string,
    fields: {
      courseId?: string;
      personId?: string;
      completedOn?: string;
    },
  ): Promise<TrainingCompletionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, training_completionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.courseId !== undefined) {
      push("course_id", fields.courseId);
    }
    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.completedOn !== undefined) {
      push("completed_on", fields.completedOn);
    }

    if (sets.length === 0) {
      return this.findById(clubId, training_completionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TrainingCompletionsRow>(
      `UPDATE ethics_training_completions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
