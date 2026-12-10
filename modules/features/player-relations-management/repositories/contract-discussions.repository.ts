import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ContractDiscussionsRow {
  id: string;
  club_id: string;
  player_id: string;
  scheduled_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ContractDiscussionsListOptions {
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

export function toContractDiscussions(row: ContractDiscussionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ContractDiscussions = ReturnType<typeof toContractDiscussions>;

export class ContractDiscussionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    scheduledAt?: string;
  }): Promise<ContractDiscussionsRow> {
    const result = await this.db.query<ContractDiscussionsRow>(
      `INSERT INTO rel_contract_discussions
         (club_id, player_id, scheduled_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.scheduledAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create contract-discussions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    contract_discussionsId: string,
  ): Promise<ContractDiscussionsRow | null> {
    const result = await this.db.query<ContractDiscussionsRow>(
      `SELECT * FROM rel_contract_discussions
       WHERE club_id = $1 AND id = $2`,
      [clubId, contract_discussionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ContractDiscussionsListOptions,
  ): Promise<{ rows: ContractDiscussionsRow[]; total: number }> {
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
      this.db.query<ContractDiscussionsRow>(
        `SELECT r.* FROM rel_contract_discussions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_contract_discussions r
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
    contract_discussionsId: string,
    fields: {
      playerId?: string;
      scheduledAt?: string;
      status?: string;
    },
  ): Promise<ContractDiscussionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, contract_discussionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, contract_discussionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ContractDiscussionsRow>(
      `UPDATE rel_contract_discussions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
