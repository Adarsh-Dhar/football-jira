import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedInjuryName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface TrainingRestrictionRow {
  id: string;
  club_id: string;
  player_id: string;
  injury_id: string | null;
  permitted_activity: string;
  effective_from: string | Date | null;
  effective_to: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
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

export function toTrainingRestriction(row: TrainingRestrictionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    injuryId: row.injury_id,
    permittedActivity: row.permitted_activity,
    effectiveFrom: isoDate(row.effective_from),
    effectiveTo: isoDate(row.effective_to),
    status: row.status,
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingRestriction = ReturnType<typeof toTrainingRestriction>;

export interface TrainingRestrictionListOptions {
    status?: string;
    playerId?: string;
    injuryId?: string;
    page: number;
    limit: number;
}

export class TrainingRestrictionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    injuryId?: string | null;
    permittedActivity: string;
    effectiveFrom?: string | Date | null;
    effectiveTo?: string | Date | null;
  }): Promise<TrainingRestrictionRow> {
    const result = await this.db.query<TrainingRestrictionRow>(
      `INSERT INTO injury_training_restrictions
         (club_id, player_id, injury_id, permitted_activity, effective_from, effective_to)
       VALUES ($1, $2, $3, $4, $5::date, $6::date)
       RETURNING *`,
      [
input.clubId,
      input.playerId,
      input.injuryId,
      input.permittedActivity,
      input.effectiveFrom,
      input.effectiveTo
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create trainingRestriction");
    }
    return row;
  }

  async findById(
    clubId: string,
    trainingRestrictionId: string,
  ): Promise<TrainingRestrictionRow | null> {
    const result = await this.db.query<TrainingRestrictionRow>(
      `SELECT x.*, p.full_name AS player_name FROM injury_training_restrictions x
       LEFT JOIN squad_players p
           ON p.club_id = x.club_id AND p.id = x.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, trainingRestrictionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrainingRestrictionListOptions,
  ): Promise<{ rows: TrainingRestrictionRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.playerId) {
      params.push(options.playerId);
      conditions.push(`x.player_id = $${params.length}`);
    }
    if (options.injuryId) {
      params.push(options.injuryId);
      conditions.push(`x.injury_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrainingRestrictionRow>(
        `SELECT x.*, p.full_name AS player_name FROM injury_training_restrictions x
         LEFT JOIN squad_players p
           ON p.club_id = x.club_id AND p.id = x.player_id
         WHERE ${where}
         ORDER BY x.effective_from DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_training_restrictions x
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
    trainingRestrictionId: string,
    fields: {
    playerId?: string | null;
    injuryId?: string | null;
    permittedActivity?: string | null;
    effectiveFrom?: string | Date | null;
    effectiveTo?: string | Date | null;
    status?: string | null;
    },
  ): Promise<TrainingRestrictionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, trainingRestrictionId];

    if (fields.playerId !== undefined) {
      params.push(fields.playerId);
      sets.push(`player_id = $${params.length}`);
    }
    if (fields.injuryId !== undefined) {
      params.push(fields.injuryId);
      sets.push(`injury_id = $${params.length}`);
    }
    if (fields.permittedActivity !== undefined) {
      params.push(fields.permittedActivity);
      sets.push(`permitted_activity = $${params.length}`);
    }
    if (fields.effectiveFrom !== undefined) {
      params.push(fields.effectiveFrom);
      sets.push(`effective_from = $${params.length}::date`);
    }
    if (fields.effectiveTo !== undefined) {
      params.push(fields.effectiveTo);
      sets.push(`effective_to = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, trainingRestrictionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TrainingRestrictionRow>(
      `UPDATE injury_training_restrictions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
