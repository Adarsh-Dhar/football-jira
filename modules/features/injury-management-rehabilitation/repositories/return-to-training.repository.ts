import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedInjuryName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface ReturnToTrainingRow {
  id: string;
  club_id: string;
  injury_id: string;
  stage: string;
  planned_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  injury_occurred_on?: string | Date | null;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toReturnToTraining(row: ReturnToTrainingRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    injuryId: row.injury_id,
    stage: row.stage,
    plannedOn: isoDate(row.planned_on),
    status: row.status,
    playerName: joinedPlayerName(row),
    injuryName: joinedInjuryName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ReturnToTraining = ReturnType<typeof toReturnToTraining>;

export interface ReturnToTrainingListOptions {
    status?: string;
    injuryId?: string;
    page: number;
    limit: number;
}

export class ReturnToTrainingRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    injuryId: string;
    stage: string;
    plannedOn?: string | Date | null;
  }): Promise<ReturnToTrainingRow> {
    const result = await this.db.query<ReturnToTrainingRow>(
      `INSERT INTO injury_return_to_training
         (club_id, injury_id, stage, planned_on)
       VALUES ($1, $2, $3, $4::date)
       RETURNING *`,
      [
input.clubId,
      input.injuryId,
      input.stage,
      input.plannedOn
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create returnToTraining");
    }
    return row;
  }

  async findById(
    clubId: string,
    returnToTrainingId: string,
  ): Promise<ReturnToTrainingRow | null> {
    const result = await this.db.query<ReturnToTrainingRow>(
      `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_return_to_training x
       LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, returnToTrainingId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReturnToTrainingListOptions,
  ): Promise<{ rows: ReturnToTrainingRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.injuryId) {
      params.push(options.injuryId);
      conditions.push(`x.injury_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ReturnToTrainingRow>(
        `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_return_to_training x
         LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
         WHERE ${where}
         ORDER BY x.planned_on DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_return_to_training x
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
    returnToTrainingId: string,
    fields: {
    injuryId?: string | null;
    stage?: string | null;
    plannedOn?: string | Date | null;
    status?: string | null;
    },
  ): Promise<ReturnToTrainingRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, returnToTrainingId];

    if (fields.injuryId !== undefined) {
      params.push(fields.injuryId);
      sets.push(`injury_id = $${params.length}`);
    }
    if (fields.stage !== undefined) {
      params.push(fields.stage);
      sets.push(`stage = $${params.length}`);
    }
    if (fields.plannedOn !== undefined) {
      params.push(fields.plannedOn);
      sets.push(`planned_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, returnToTrainingId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ReturnToTrainingRow>(
      `UPDATE injury_return_to_training
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
