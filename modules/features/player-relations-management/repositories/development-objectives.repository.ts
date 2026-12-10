import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DevelopmentObjectivesRow {
  id: string;
  club_id: string;
  player_id: string;
  objective: string;
  review_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DevelopmentObjectivesListOptions {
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

export function toDevelopmentObjectives(row: DevelopmentObjectivesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    objective: row.objective ?? undefined,
    reviewOn: row.review_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DevelopmentObjectives = ReturnType<typeof toDevelopmentObjectives>;

export class DevelopmentObjectivesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    objective: string;
    reviewOn?: string;
  }): Promise<DevelopmentObjectivesRow> {
    const result = await this.db.query<DevelopmentObjectivesRow>(
      `INSERT INTO rel_development_objectives
         (club_id, player_id, objective, review_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.objective,
        input.reviewOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create development-objectives record");
    }
    return row;
  }

  async findById(
    clubId: string,
    development_objectivesId: string,
  ): Promise<DevelopmentObjectivesRow | null> {
    const result = await this.db.query<DevelopmentObjectivesRow>(
      `SELECT * FROM rel_development_objectives
       WHERE club_id = $1 AND id = $2`,
      [clubId, development_objectivesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DevelopmentObjectivesListOptions,
  ): Promise<{ rows: DevelopmentObjectivesRow[]; total: number }> {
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
      this.db.query<DevelopmentObjectivesRow>(
        `SELECT r.* FROM rel_development_objectives r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_development_objectives r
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
    development_objectivesId: string,
    fields: {
      playerId?: string;
      objective?: string;
      reviewOn?: string;
      status?: string;
    },
  ): Promise<DevelopmentObjectivesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, development_objectivesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.objective !== undefined) {
      push("objective", fields.objective);
    }
    if (fields.reviewOn !== undefined) {
      push("review_on", fields.reviewOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, development_objectivesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DevelopmentObjectivesRow>(
      `UPDATE rel_development_objectives
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
