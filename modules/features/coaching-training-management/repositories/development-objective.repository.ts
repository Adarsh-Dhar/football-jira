import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface DevelopmentObjectiveRow {
  id: string;
  club_id: string;
  player_id: string;
  objective: string;
  review_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface DevelopmentObjectiveListOptions {
  status?: string;
  playerId?: string;
  reviewBefore?: string;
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

export function toDevelopmentObjective(row: DevelopmentObjectiveRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    objective: row.objective,
    reviewOn: dateOnly(row.review_on) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DevelopmentObjective = ReturnType<
  typeof toDevelopmentObjective
>;

export class DevelopmentObjectiveRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    objective: string;
    reviewOn?: string;
    status?: string;
  }): Promise<DevelopmentObjectiveRow> {
    const result = await this.db.query<DevelopmentObjectiveRow>(
      `INSERT INTO coach_development_objectives
         (club_id, player_id, objective, review_on, status)
       VALUES ($1, $2, $3, $4::date, COALESCE($5, 'active'))
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.objective,
        input.reviewOn ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create development objective");
    }
    return row;
  }

  async findById(
    clubId: string,
    objectiveId: string,
  ): Promise<DevelopmentObjectiveRow | null> {
    const result = await this.db.query<DevelopmentObjectiveRow>(
      `SELECT o.*,
              COALESCE(p.full_name,
                       NULLIF(TRIM(ap.first_name || ' ' || ap.last_name), ''))
                AS player_name
       FROM coach_development_objectives o
       LEFT JOIN squad_players p
             ON p.club_id = o.club_id AND p.id = o.player_id
       LEFT JOIN academy_players ap
             ON ap.club_id = o.club_id AND ap.id = o.player_id
       WHERE o.club_id = $1 AND o.id = $2`,
      [clubId, objectiveId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DevelopmentObjectiveListOptions,
  ): Promise<{ rows: DevelopmentObjectiveRow[]; total: number }> {
    const conditions = ["o.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("o.status = ?", options.status);
    }
    if (options.playerId) {
      add("o.player_id = ?", options.playerId);
    }
    if (options.reviewBefore) {
      add("o.review_on <= ?::date", options.reviewBefore);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DevelopmentObjectiveRow>(
        `SELECT o.*,
                COALESCE(p.full_name,
                         NULLIF(TRIM(ap.first_name || ' ' || ap.last_name), ''))
                  AS player_name
         FROM coach_development_objectives o
         LEFT JOIN squad_players p
               ON p.club_id = o.club_id AND p.id = o.player_id
         LEFT JOIN academy_players ap
               ON ap.club_id = o.club_id AND ap.id = o.player_id
         WHERE ${where}
         ORDER BY o.review_on NULLS LAST, o.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM coach_development_objectives o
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
    objectiveId: string,
    fields: {
      playerId?: string;
      objective?: string;
      reviewOn?: string | null;
      status?: string;
    },
  ): Promise<DevelopmentObjectiveRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, objectiveId];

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
      params.push(fields.reviewOn);
      sets.push(`review_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, objectiveId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DevelopmentObjectiveRow>(
      `UPDATE coach_development_objectives
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
