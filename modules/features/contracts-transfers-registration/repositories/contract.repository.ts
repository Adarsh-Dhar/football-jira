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
  weekly_salary: string | number | null;
  currency: string | null;
  signing_bonus: string | number | null;
  performance_bonus: string | number | null;
  release_clause: string | null;
  agent_id: string | null;
  rejection_reason: string | null;
  rejected_by_user_id: string | null;
  rejected_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ContractListOptions {
  status?: string;
  search?: string;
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

function num(value: string | number | null | undefined): number | undefined {
  if (value === null || value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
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
    weeklySalary: num(row.weekly_salary),
    currency: optIso(row.currency),
    signingBonus: num(row.signing_bonus),
    performanceBonus: num(row.performance_bonus),
    releaseClause: optIso(row.release_clause),
    agentId: optIso(row.agent_id),
    status: row.status,
    rejectionReason: optIso(row.rejection_reason),
    rejectedByUserId: optIso(row.rejected_by_user_id),
    rejectedAt: iso(row.rejected_at),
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
    weeklySalary?: number;
    currency?: string;
    signingBonus?: number;
    performanceBonus?: number;
    releaseClause?: string;
    agentId?: string;
  }): Promise<ContractRow> {
    const result = await this.db.query<ContractRow>(
      `INSERT INTO ctr_contracts
         (club_id, title, player_id, starts_on, expires_on, document_key,
          weekly_salary, currency, signing_bonus, performance_bonus,
          release_clause, agent_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId ?? null,
        input.startsOn ?? null,
        input.expiresOn ?? null,
        input.documentKey ?? null,
        input.weeklySalary ?? null,
        input.currency ?? null,
        input.signingBonus ?? null,
        input.performanceBonus ?? null,
        input.releaseClause ?? null,
        input.agentId ?? null,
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

    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `(r.title ILIKE $${params.length} OR p.full_name ILIKE $${params.length})`,
      );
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
         LEFT JOIN squad_players p
           ON p.club_id = r.club_id AND p.id = r.player_id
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
      weeklySalary?: number;
      currency?: string;
      signingBonus?: number;
      performanceBonus?: number;
      releaseClause?: string;
      agentId?: string;
      status?: string;
      rejectionReason?: string | null;
      rejectedByUserId?: string | null;
      rejectedAt?: string | null;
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
    if (fields.weeklySalary !== undefined) {
      push("weekly_salary", fields.weeklySalary);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }
    if (fields.signingBonus !== undefined) {
      push("signing_bonus", fields.signingBonus);
    }
    if (fields.performanceBonus !== undefined) {
      push("performance_bonus", fields.performanceBonus);
    }
    if (fields.releaseClause !== undefined) {
      push("release_clause", fields.releaseClause);
    }
    if (fields.agentId !== undefined) {
      push("agent_id", fields.agentId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.rejectionReason !== undefined) {
      push("rejection_reason", fields.rejectionReason);
    }
    if (fields.rejectedByUserId !== undefined) {
      push("rejected_by_user_id", fields.rejectedByUserId);
    }
    if (fields.rejectedAt !== undefined) {
      push("rejected_at", fields.rejectedAt);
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
