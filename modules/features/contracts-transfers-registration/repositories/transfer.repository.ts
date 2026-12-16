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
  transfer_fee: string | number | null;
  currency: string | null;
  payment_terms: string | null;
  sell_on_percent: string | number | null;
  loan_fee: string | number | null;
  wage_contribution_percent: string | number | null;
  milestones: unknown;
  status: string;
  rejection_reason: string | null;
  rejected_by_user_id: string | null;
  rejected_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TransferListOptions {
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
    transferFee: num(row.transfer_fee),
    currency: optIso(row.currency),
    paymentTerms: optIso(row.payment_terms),
    sellOnPercent: num(row.sell_on_percent),
    loanFee: num(row.loan_fee),
    wageContributionPercent: num(row.wage_contribution_percent),
    milestones: Array.isArray(row.milestones) ? row.milestones : undefined,
    status: row.status,
    rejectionReason: optIso(row.rejection_reason),
    rejectedByUserId: optIso(row.rejected_by_user_id),
    rejectedAt: iso(row.rejected_at),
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
    transferFee?: number;
    currency?: string;
    paymentTerms?: string;
    sellOnPercent?: number;
    loanFee?: number;
    wageContributionPercent?: number;
    milestones?: Record<string, unknown>[];
  }): Promise<TransferRow> {
    const result = await this.db.query<TransferRow>(
      `INSERT INTO ctr_transfers
         (club_id, title, player_id, other_club, direction, window_id,
          transfer_fee, currency, payment_terms, sell_on_percent,
          loan_fee, wage_contribution_percent, milestones)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId ?? null,
        input.otherClub ?? null,
        input.direction ?? null,
        input.windowId ?? null,
        input.transferFee ?? null,
        input.currency ?? null,
        input.paymentTerms ?? null,
        input.sellOnPercent ?? null,
        input.loanFee ?? null,
        input.wageContributionPercent ?? null,
        input.milestones ? JSON.stringify(input.milestones) : null,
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

    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `(r.title ILIKE $${params.length} OR p.full_name ILIKE $${params.length} OR r.other_club ILIKE $${params.length})`,
      );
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
    transferId: string,
    fields: {
      title?: string;
      playerId?: string;
      otherClub?: string;
      direction?: string;
      windowId?: string;
      transferFee?: number;
      currency?: string;
      paymentTerms?: string;
      sellOnPercent?: number;
      loanFee?: number;
      wageContributionPercent?: number;
      milestones?: Record<string, unknown>[];
      status?: string;
      rejectionReason?: string | null;
      rejectedByUserId?: string | null;
      rejectedAt?: string | null;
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
    if (fields.transferFee !== undefined) {
      push("transfer_fee", fields.transferFee);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }
    if (fields.paymentTerms !== undefined) {
      push("payment_terms", fields.paymentTerms);
    }
    if (fields.sellOnPercent !== undefined) {
      push("sell_on_percent", fields.sellOnPercent);
    }
    if (fields.loanFee !== undefined) {
      push("loan_fee", fields.loanFee);
    }
    if (fields.wageContributionPercent !== undefined) {
      push("wage_contribution_percent", fields.wageContributionPercent);
    }
    if (fields.milestones !== undefined) {
      push("milestones", JSON.stringify(fields.milestones));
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
