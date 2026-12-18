import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SupportRequestsRow {
  id: string;
  club_id: string;
  player_id: string;
  request_type: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface SupportRequestsListOptions {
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

export function toSupportRequests(row: SupportRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: row.player_name ?? undefined,
    requestType: row.request_type ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SupportRequests = ReturnType<typeof toSupportRequests>;

export class SupportRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    requestType: string;
  }): Promise<SupportRequestsRow> {
    const result = await this.db.query<SupportRequestsRow>(
      `INSERT INTO welf_support_requests
         (club_id, player_id, request_type)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.requestType,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create support-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    support_requestsId: string,
  ): Promise<SupportRequestsRow | null> {
    const result = await this.db.query<SupportRequestsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM welf_support_requests r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, support_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SupportRequestsListOptions,
  ): Promise<{ rows: SupportRequestsRow[]; total: number }> {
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
      this.db.query<SupportRequestsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM welf_support_requests r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_support_requests r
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
    support_requestsId: string,
    fields: {
      playerId?: string;
      requestType?: string;
      status?: string;
    },
  ): Promise<SupportRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, support_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.requestType !== undefined) {
      push("request_type", fields.requestType);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, support_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SupportRequestsRow>(
      `UPDATE welf_support_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
