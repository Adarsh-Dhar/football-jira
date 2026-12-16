import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ContractRow {
  id: string;
  club_id: string;
  title: string;
  player_id: string | null;
  player_name?: string | null;
  starts_on: string | null;
  expires_on: string | null;
  document_key: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ContractListOptions {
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

export function toContract(row: ContractRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    playerId: optIso(row.player_id),
    playerName: row.player_name ?? undefined,
    startsOn: optIso(row.starts_on),
    expiresOn: optIso(row.expires_on),
    documentKey: optIso(row.document_key),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Contract = ReturnType<typeof toContract>;

export class ContractRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    playerId?: string;
    startsOn?: string;
    expiresOn?: string;
    documentKey?: string;
  }): Promise<ContractRow> {
    const result = await this.db.query<ContractRow>(
      `INSERT INTO ctr_contracts
         (club_id, title, player_id, starts_on, expires_on, document_key)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId ?? null,
        input.startsOn ?? null,
        input.expiresOn ?? null,
        input.documentKey ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create contract");
    }
    return row;
  }

  async findById(
    clubId: string,
    contractId: string,
  ): Promise<ContractRow | null> {
    const result = await this.db.query<ContractRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM ctr_contracts r
       LEFT JOIN squad_players p
         ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, contractId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ContractListOptions,
  ): Promise<{ rows: ContractRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ContractRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM ctr_contracts r
         LEFT JOIN squad_players p
           ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_contracts r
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
    contractId: string,
    fields: {
      title?: string;
      playerId?: string;
      startsOn?: string;
      expiresOn?: string;
      documentKey?: string;
      status?: string;
    },
  ): Promise<ContractRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, contractId];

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
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.expiresOn !== undefined) {
      push("expires_on", fields.expiresOn);
    }
    if (fields.documentKey !== undefined) {
      push("document_key", fields.documentKey);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, contractId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ContractRow>(
      `UPDATE ctr_contracts
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
