import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TrainingRecordsRow {
  id: string;
  club_id: string;
  staff_id: string;
  course: string;
  completed_on: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface TrainingRecordsListOptions {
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

export function toTrainingRecords(row: TrainingRecordsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id ?? undefined,
    course: row.course ?? undefined,
    completedOn: row.completed_on ?? undefined,
    staffName: row.staff_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingRecords = ReturnType<typeof toTrainingRecords>;

export class TrainingRecordsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    course: string;
    completedOn?: string;
  }): Promise<TrainingRecordsRow> {
    const result = await this.db.query<TrainingRecordsRow>(
      `INSERT INTO hr_training_records
         (club_id, staff_id, course, completed_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.staffId,
        input.course,
        input.completedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create training-records record");
    }
    return row;
  }

  async findById(
    clubId: string,
    training_recordsId: string,
  ): Promise<TrainingRecordsRow | null> {
    const result = await this.db.query<TrainingRecordsRow>(
      `SELECT r.*, s.full_name AS staff_name
       FROM hr_training_records r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.staff_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, training_recordsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrainingRecordsListOptions,
  ): Promise<{ rows: TrainingRecordsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrainingRecordsRow>(
        `SELECT r.*, s.full_name AS staff_name
         FROM hr_training_records r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.staff_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM hr_training_records r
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
    training_recordsId: string,
    fields: {
      staffId?: string;
      course?: string;
      completedOn?: string;
    },
  ): Promise<TrainingRecordsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, training_recordsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.staffId !== undefined) {
      push("staff_id", fields.staffId);
    }
    if (fields.course !== undefined) {
      push("course", fields.course);
    }
    if (fields.completedOn !== undefined) {
      push("completed_on", fields.completedOn);
    }

    if (sets.length === 0) {
      return this.findById(clubId, training_recordsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TrainingRecordsRow>(
      `UPDATE hr_training_records
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
