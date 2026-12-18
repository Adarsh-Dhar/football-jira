import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ConcernsRequestsRow {
  id: string;
  club_id: string;
  player_id: string;
  summary: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface ConcernsRequestsListOptions {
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

export function toConcernsRequests(row: ConcernsRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: row.player_name ?? undefined,
    summary: row.summary ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ConcernsRequests = ReturnType<typeof toConcernsRequests>;

export class ConcernsRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    summary: string;
  }): Promise<ConcernsRequestsRow> {
    const result = await this.db.query<ConcernsRequestsRow>(
      `INSERT INTO rel_concerns_requests
         (club_id, player_id, summary)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.summary,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create concerns-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    concerns_requestsId: string,
  ): Promise<ConcernsRequestsRow | null> {
    const result = await this.db.query<ConcernsRequestsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM rel_concerns_requests r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, concerns_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ConcernsRequestsListOptions,
  ): Promise<{ rows: ConcernsRequestsRow[]; total: number }> {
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
      this.db.query<ConcernsRequestsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM rel_concerns_requests r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_concerns_requests r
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
    concerns_requestsId: string,
    fields: {
      playerId?: string;
      summary?: string;
      status?: string;
    },
  ): Promise<ConcernsRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, concerns_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, concerns_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ConcernsRequestsRow>(
      `UPDATE rel_concerns_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
