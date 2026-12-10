import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TrainingProgrammeRow {
  id: string;
  club_id: string;
  title: string;
  start_on: string | Date;
  end_on: string | Date;
  matchweek_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TrainingProgrammeListOptions {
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

function dateOnly(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

export function toTrainingProgramme(row: TrainingProgrammeRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    startOn: dateOnly(row.start_on),
    endOn: dateOnly(row.end_on),
    matchweekRef: row.matchweek_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingProgramme = ReturnType<typeof toTrainingProgramme>;

export class TrainingProgrammeRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    startOn: string;
    endOn: string;
    matchweekRef?: string;
    status?: string;
  }): Promise<TrainingProgrammeRow> {
    const result = await this.db.query<TrainingProgrammeRow>(
      `INSERT INTO coach_training_programmes
         (club_id, title, start_on, end_on, matchweek_ref, status)
       VALUES ($1, $2, $3::date, $4::date, $5, COALESCE($6, 'draft'))
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.startOn,
        input.endOn,
        input.matchweekRef ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create training programme");
    }
    return row;
  }

  async findById(
    clubId: string,
    programmeId: string,
  ): Promise<TrainingProgrammeRow | null> {
    const result = await this.db.query<TrainingProgrammeRow>(
      `SELECT * FROM coach_training_programmes
       WHERE club_id = $1 AND id = $2`,
      [clubId, programmeId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrainingProgrammeListOptions,
  ): Promise<{ rows: TrainingProgrammeRow[]; total: number }> {
    const conditions = ["p.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("p.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrainingProgrammeRow>(
        `SELECT p.* FROM coach_training_programmes p
         WHERE ${where}
         ORDER BY p.start_on DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_training_programmes p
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
    programmeId: string,
    fields: {
      title?: string;
      startOn?: string;
      endOn?: string;
      matchweekRef?: string | null;
      status?: string;
    },
  ): Promise<TrainingProgrammeRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, programmeId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.startOn !== undefined) {
      params.push(fields.startOn);
      sets.push(`start_on = $${params.length}::date`);
    }
    if (fields.endOn !== undefined) {
      params.push(fields.endOn);
      sets.push(`end_on = $${params.length}::date`);
    }
    if (fields.matchweekRef !== undefined) {
      push("matchweek_ref", fields.matchweekRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, programmeId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TrainingProgrammeRow>(
      `UPDATE coach_training_programmes
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
