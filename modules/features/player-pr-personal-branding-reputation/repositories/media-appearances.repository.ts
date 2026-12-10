import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MediaAppearancesRow {
  id: string;
  club_id: string;
  player_id: string;
  title: string;
  starts_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MediaAppearancesListOptions {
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

export function toMediaAppearances(row: MediaAppearancesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    title: row.title ?? undefined,
    startsAt: iso(row.starts_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MediaAppearances = ReturnType<typeof toMediaAppearances>;

export class MediaAppearancesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    title: string;
    startsAt?: string;
  }): Promise<MediaAppearancesRow> {
    const result = await this.db.query<MediaAppearancesRow>(
      `INSERT INTO ppr_media_appearances
         (club_id, player_id, title, starts_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.title,
        input.startsAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create media-appearances record");
    }
    return row;
  }

  async findById(
    clubId: string,
    media_appearancesId: string,
  ): Promise<MediaAppearancesRow | null> {
    const result = await this.db.query<MediaAppearancesRow>(
      `SELECT * FROM ppr_media_appearances
       WHERE club_id = $1 AND id = $2`,
      [clubId, media_appearancesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MediaAppearancesListOptions,
  ): Promise<{ rows: MediaAppearancesRow[]; total: number }> {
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
      this.db.query<MediaAppearancesRow>(
        `SELECT r.* FROM ppr_media_appearances r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_media_appearances r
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
    media_appearancesId: string,
    fields: {
      playerId?: string;
      title?: string;
      startsAt?: string;
      status?: string;
    },
  ): Promise<MediaAppearancesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, media_appearancesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, media_appearancesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MediaAppearancesRow>(
      `UPDATE ppr_media_appearances
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
