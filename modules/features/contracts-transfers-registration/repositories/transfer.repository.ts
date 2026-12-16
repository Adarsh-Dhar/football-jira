import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TransferRow {
  id: string;
  club_id: string;
  title: string;
  player_id: string | null;
  player_name?: string | null;
  other_club: string | null;
  direction: string | null;
  window_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TransferListOptions {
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

function optIso(value: string | Date | null | undefined): string | undefined {
  return iso(value) ?? undefined;
}

export function toTransfer(row: TransferRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    playerId: optIso(row.player_id),
    playerName: row.player_name ?? undefined,
    otherClub: optIso(row.other_club),
    direction: optIso(row.direction),
    windowId: optIso(row.window_id),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Transfer = ReturnType<typeof toTransfer>;

export class TransferRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    playerId?: string;
    otherClub?: string;
    direction?: string;
    windowId?: string;
  }): Promise<TransferRow> {
    const result = await this.db.query<TransferRow>(
      `INSERT INTO ctr_transfers
         (club_id, title, player_id, other_club, direction, window_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId ?? null,
        input.otherClub ?? null,
        input.direction ?? null,
        input.windowId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create transfer");
    }
    return row;
  }

  async findById(
    clubId: string,
    transferId: string,
  ): Promise<TransferRow | null> {
    const result = await this.db.query<TransferRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM ctr_transfers r
       LEFT JOIN squad_players p
         ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, transferId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TransferListOptions,
  ): Promise<{ rows: TransferRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TransferRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM ctr_transfers r
         LEFT JOIN squad_players p
           ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_transfers r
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
    transferId: string,
    fields: {
      title?: string;
      playerId?: string;
      otherClub?: string;
      direction?: string;
      windowId?: string;
      status?: string;
    },
  ): Promise<TransferRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, transferId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.otherClub !== undefined) {
      push("other_club", fields.otherClub);
    }
    if (fields.direction !== undefined) {
      push("direction", fields.direction);
    }
    if (fields.windowId !== undefined) {
      push("window_id", fields.windowId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, transferId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TransferRow>(
      `UPDATE ctr_transfers
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
