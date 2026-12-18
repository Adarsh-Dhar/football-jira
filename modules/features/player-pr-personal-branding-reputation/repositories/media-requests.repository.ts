import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MediaRequestsRow {
  id: string;
  club_id: string;
  outlet: string;
  request_type: string;
  requested_for: string | null;
  player_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface MediaRequestsListOptions {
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

export function toMediaRequests(row: MediaRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    outlet: row.outlet ?? undefined,
    requestType: row.request_type ?? undefined,
    requestedFor: iso(row.requested_for) ?? undefined,
    playerId: row.player_id ?? undefined,
    playerName: row.player_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MediaRequests = ReturnType<typeof toMediaRequests>;

export class MediaRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    outlet: string;
    requestType: string;
    requestedFor?: string;
    playerId?: string;
  }): Promise<MediaRequestsRow> {
    const result = await this.db.query<MediaRequestsRow>(
      `INSERT INTO ppr_media_requests
         (club_id, outlet, request_type, requested_for, player_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.outlet,
        input.requestType,
        input.requestedFor,
        input.playerId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create media-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    media_requestsId: string,
  ): Promise<MediaRequestsRow | null> {
    const result = await this.db.query<MediaRequestsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM ppr_media_requests r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, media_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MediaRequestsListOptions,
  ): Promise<{ rows: MediaRequestsRow[]; total: number }> {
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
      this.db.query<MediaRequestsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM ppr_media_requests r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_media_requests r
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
    media_requestsId: string,
    fields: {
      outlet?: string;
      requestType?: string;
      requestedFor?: string;
      playerId?: string;
      status?: string;
    },
  ): Promise<MediaRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, media_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.outlet !== undefined) {
      push("outlet", fields.outlet);
    }
    if (fields.requestType !== undefined) {
      push("request_type", fields.requestType);
    }
    if (fields.requestedFor !== undefined) {
      push("requested_for", fields.requestedFor);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, media_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MediaRequestsRow>(
      `UPDATE ppr_media_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
