import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface TrainingLoadRow {
  id: string;
  club_id: string;
  player_id: string;
  load_date: string | Date;
  load_value: string | number | null;
  load_unit: string | null;
  source_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name: string | null;
}

export interface TrainingLoadListOptions {
  playerId?: string;
  from?: string;
  to?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

function toNumber(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function toTrainingLoad(row: TrainingLoadRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: joinedPlayerName(row),
    loadDate: isoDate(row.load_date),
    loadValue: toNumber(row.load_value) ?? undefined,
    loadUnit: row.load_unit ?? undefined,
    sourceRef: row.source_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type TrainingLoad = ReturnType<typeof toTrainingLoad>;

export class TrainingLoadRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    loadDate: string;
    loadValue?: number;
    loadUnit?: string;
    sourceRef?: string;
  }): Promise<TrainingLoadRow> {
    const result = await this.db.query<TrainingLoadRow>(
      `INSERT INTO perf_training_loads
         (club_id, player_id, load_date, load_value, load_unit, source_ref)
       VALUES ($1, $2, $3::date, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.loadDate,
        input.loadValue ?? null,
        input.loadUnit ?? null,
        input.sourceRef ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create training load");
    }
    return row;
  }

  async findById(
    clubId: string,
    trainingLoadId: string,
  ): Promise<TrainingLoadRow | null> {
    const result = await this.db.query<TrainingLoadRow>(
      `SELECT t.*, p.full_name AS player_name
       FROM perf_training_loads t
       LEFT JOIN squad_players p
             ON p.club_id = t.club_id AND p.id = t.player_id
       WHERE t.club_id = $1 AND t.id = $2`,
      [clubId, trainingLoadId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrainingLoadListOptions,
  ): Promise<{ rows: TrainingLoadRow[]; total: number }> {
    const conditions = ["t.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("t.player_id = ?", options.playerId);
    }
    if (options.from) {
      add("t.load_date >= ?::date", options.from);
    }
    if (options.to) {
      add("t.load_date <= ?::date", options.to);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrainingLoadRow>(
        `SELECT t.*, p.full_name AS player_name
         FROM perf_training_loads t
         LEFT JOIN squad_players p
               ON p.club_id = t.club_id AND p.id = t.player_id
         WHERE ${where}
         ORDER BY t.load_date DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_training_loads t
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
    trainingLoadId: string,
    fields: {
      playerId?: string;
      loadDate?: string;
      loadValue?: number | null;
      loadUnit?: string | null;
      sourceRef?: string | null;
    },
  ): Promise<TrainingLoadRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, trainingLoadId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.loadDate !== undefined) {
      params.push(fields.loadDate);
      sets.push(`load_date = $${params.length}::date`);
    }
    if (fields.loadValue !== undefined) {
      push("load_value", fields.loadValue);
    }
    if (fields.loadUnit !== undefined) {
      push("load_unit", fields.loadUnit);
    }
    if (fields.sourceRef !== undefined) {
      push("source_ref", fields.sourceRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, trainingLoadId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TrainingLoadRow>(
      `UPDATE perf_training_loads
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
