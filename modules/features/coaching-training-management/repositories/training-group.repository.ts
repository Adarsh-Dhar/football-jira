import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedCoachName } from "../utils/joined-names.utils.ts";

export interface TrainingGroupRow {
  id: string;
  club_id: string;
  name: string;
  coach_id: string | null;
  description: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  coach_name?: string | null;
}

export interface TrainingGroupListOptions {
  status?: string;
  coachId?: string;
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

export function toTrainingGroup(row: TrainingGroupRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    coachId: row.coach_id ?? undefined,
    coachName: joinedCoachName(row),
    description: row.description ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingGroup = ReturnType<typeof toTrainingGroup>;

export class TrainingGroupRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    coachId?: string;
    description?: string;
  }): Promise<TrainingGroupRow> {
    const result = await this.db.query<TrainingGroupRow>(
      `INSERT INTO coach_training_groups
         (club_id, name, coach_id, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.coachId ?? null,
        input.description ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create training group");
    }
    return row;
  }

  async findById(
    clubId: string,
    groupId: string,
  ): Promise<TrainingGroupRow | null> {
    const result = await this.db.query<TrainingGroupRow>(
      `SELECT g.*, TRIM(c.first_name || ' ' || c.last_name) AS coach_name
       FROM coach_training_groups g
       LEFT JOIN academy_coaches c
             ON c.club_id = g.club_id AND c.id = g.coach_id
       WHERE g.club_id = $1 AND g.id = $2`,
      [clubId, groupId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrainingGroupListOptions,
  ): Promise<{ rows: TrainingGroupRow[]; total: number }> {
    const conditions = ["g.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("g.status = ?", options.status);
    }
    if (options.coachId) {
      add("g.coach_id = ?", options.coachId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrainingGroupRow>(
        `SELECT g.*, TRIM(c.first_name || ' ' || c.last_name) AS coach_name
         FROM coach_training_groups g
         LEFT JOIN academy_coaches c
               ON c.club_id = g.club_id AND c.id = g.coach_id
         WHERE ${where}
         ORDER BY g.name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_training_groups g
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
    groupId: string,
    fields: {
      name?: string;
      coachId?: string | null;
      description?: string | null;
      status?: string;
    },
  ): Promise<TrainingGroupRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, groupId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.coachId !== undefined) {
      push("coach_id", fields.coachId);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, groupId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TrainingGroupRow>(
      `UPDATE coach_training_groups
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
