import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface NegotiationEntryRow {
  id: string;
  club_id: string;
  contract_id: string | null;
  transfer_id: string | null;
  actor_user_id: string | null;
  offer: unknown;
  notes: string | null;
  created_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function optIso(value: string | Date | null | undefined): string | undefined {
  return iso(value) ?? undefined;
}

export function toNegotiationEntry(row: NegotiationEntryRow) {
  return {
    id: row.id,
    contractId: optIso(row.contract_id),
    transferId: optIso(row.transfer_id),
    actorUserId: optIso(row.actor_user_id),
    offer: row.offer ?? undefined,
    notes: optIso(row.notes),
    createdAt: iso(row.created_at),
  };
}

export type NegotiationEntry = ReturnType<typeof toNegotiationEntry>;

export class NegotiationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    contractId?: string;
    transferId?: string;
    actorUserId?: string | null;
    offer?: Record<string, unknown>;
    notes?: string;
  }): Promise<NegotiationEntryRow> {
    const result = await this.db.query<NegotiationEntryRow>(
      `INSERT INTO ctr_negotiation_entries
         (club_id, contract_id, transfer_id, actor_user_id, offer, notes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.contractId ?? null,
        input.transferId ?? null,
        input.actorUserId ?? null,
        input.offer ? JSON.stringify(input.offer) : null,
        input.notes ?? null,
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record negotiation entry");
    }
    return row;
  }

  async listForContract(
    clubId: string,
    contractId: string,
  ): Promise<NegotiationEntryRow[]> {
    const result = await this.db.query<NegotiationEntryRow>(
      `SELECT * FROM ctr_negotiation_entries
       WHERE club_id = $1 AND contract_id = $2
       ORDER BY created_at DESC`,
      [clubId, contractId],
    );
    return result.rows;
  }

  async listForTransfer(
    clubId: string,
    transferId: string,
  ): Promise<NegotiationEntryRow[]> {
    const result = await this.db.query<NegotiationEntryRow>(
      `SELECT * FROM ctr_negotiation_entries
       WHERE club_id = $1 AND transfer_id = $2
       ORDER BY created_at DESC`,
      [clubId, transferId],
    );
    return result.rows;
  }
}
