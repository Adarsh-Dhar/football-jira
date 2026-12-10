import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MediaTrainingRow {
  id: string;
  club_id: string;
  player_id: string | null;
  session_on: string;
  trainer: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MediaTrainingListOptions {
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

export function toMediaTraining(row: MediaTrainingRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    sessionOn: row.session_on ?? undefined,
    trainer: row.trainer ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MediaTraining = ReturnType<typeof toMediaTraining>;

export class MediaTrainingRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId?: string;
    sessionOn: string;
    trainer?: string;
  }): Promise<MediaTrainingRow> {
    const result = await this.db.query<MediaTrainingRow>(
      `INSERT INTO ppr_media_training
         (club_id, player_id, session_on, trainer)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.sessionOn,
        input.trainer,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create media-training record");
    }
    return row;
  }

  async findById(
    clubId: string,
    media_trainingId: string,
  ): Promise<MediaTrainingRow | null> {
    const result = await this.db.query<MediaTrainingRow>(
      `SELECT * FROM ppr_media_training
       WHERE club_id = $1 AND id = $2`,
      [clubId, media_trainingId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MediaTrainingListOptions,
  ): Promise<{ rows: MediaTrainingRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<MediaTrainingRow>(
        `SELECT r.* FROM ppr_media_training r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_media_training r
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
    media_trainingId: string,
    fields: {
      playerId?: string;
      sessionOn?: string;
      trainer?: string;
    },
  ): Promise<MediaTrainingRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, media_trainingId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.sessionOn !== undefined) {
      push("session_on", fields.sessionOn);
    }
    if (fields.trainer !== undefined) {
      push("trainer", fields.trainer);
    }

    if (sets.length === 0) {
      return this.findById(clubId, media_trainingId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MediaTrainingRow>(
      `UPDATE ppr_media_training
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
