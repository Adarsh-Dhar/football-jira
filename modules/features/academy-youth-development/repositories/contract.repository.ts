import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface ContractRow {
  id: string;
  club_id: string;
  player_id: string | null;
  guardian_id: string | null;
  registration_id: string | null;
  contract_type: string;
  title: string;
  status: string;
  document_id: string | null;
  signature_provider: string | null;
  signature_envelope_id: string | null;
  signed_at: string | Date | null;
  start_date: string | Date | null;
  end_date: string | Date | null;
  terms: string | null;
  notes: string | null;
  approval_notes: string | null;
  renewals: number;
  created_by: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ContractListOptions {
  playerId?: string;
  guardianId?: string;
  type?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toContract(row: ContractRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    guardianId: row.guardian_id ?? undefined,
    registrationId: row.registration_id ?? undefined,
    type: row.contract_type,
    title: row.title,
    status: row.status,
    documentId: row.document_id ?? undefined,
    signatureProvider: row.signature_provider ?? undefined,
    signatureEnvelopeId: row.signature_envelope_id ?? undefined,
    signedAt: iso(row.signed_at) ?? undefined,
    startDate: isoDate(row.start_date) ?? undefined,
    endDate: isoDate(row.end_date) ?? undefined,
    terms: row.terms ?? undefined,
    notes: row.notes ?? undefined,
    approvalNotes: row.approval_notes ?? undefined,
    renewals: row.renewals,
    createdBy: row.created_by ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Contract = ReturnType<typeof toContract>;

export class ContractRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId?: string;
    guardianId?: string;
    registrationId?: string;
    type: string;
    title: string;
    terms?: string;
    startDate?: string;
    endDate?: string;
    createdBy?: string;
  }): Promise<ContractRow> {
    const result = await this.db.query<ContractRow>(
      `INSERT INTO contracts
         (club_id, player_id, guardian_id, registration_id,
          contract_type, title, terms, start_date, end_date,
          created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date, $9::date, $10)
       RETURNING *`,
      [
        input.clubId,
        input.playerId ?? null,
        input.guardianId ?? null,
        input.registrationId ?? null,
        input.type,
        input.title,
        input.terms ?? null,
        input.startDate ?? null,
        input.endDate ?? null,
        input.createdBy ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create agreement");
    }
    return row;
  }

  async findById(
    clubId: string,
    contractId: string,
  ): Promise<ContractRow | null> {
    const result = await this.db.query<ContractRow>(
      `SELECT * FROM contracts
       WHERE club_id = $1 AND id = $2`,
      [clubId, contractId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ContractListOptions,
  ): Promise<{ rows: ContractRow[]; total: number }> {
    const conditions = ["c.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("c.player_id = ?", options.playerId);
    }
    if (options.guardianId) {
      add("c.guardian_id = ?", options.guardianId);
    }
    if (options.type) {
      add("c.contract_type = ?", options.type);
    }
    if (options.status) {
      add("c.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ContractRow>(
        `SELECT c.* FROM contracts c
         WHERE ${where}
         ORDER BY c.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM contracts c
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
      type?: string;
      title?: string;
      terms?: string | null;
      notes?: string | null;
      startDate?: string | null;
      endDate?: string | null;
      status?: string;
      approvalNotes?: string | null;
      documentId?: string | null;
      signatureProvider?: string | null;
      signatureEnvelopeId?: string | null;
      signedAt?: string | null;
      renewals?: number;
    },
  ): Promise<ContractRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, contractId];

    const columns: Record<string, string> = {
      type: "contract_type",
      title: "title",
      terms: "terms",
      notes: "notes",
      startDate: "start_date",
      endDate: "end_date",
      status: "status",
      approvalNotes: "approval_notes",
      documentId: "document_id",
      signatureProvider: "signature_provider",
      signatureEnvelopeId: "signature_envelope_id",
      signedAt: "signed_at",
      renewals: "renewals",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "start_date" || column === "end_date"
            ? `${column} = $${params.length}::date`
            : column === "signed_at"
              ? `${column} = $${params.length}::timestamptz`
              : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, contractId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ContractRow>(
      `UPDATE contracts
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async findExpiring(
    clubId: string,
    withinDays: number,
  ): Promise<ContractRow[]> {
    const result = await this.db.query<ContractRow>(
      `SELECT * FROM contracts
       WHERE club_id = $1
         AND status IN ('signed', 'active')
         AND end_date IS NOT NULL
         AND end_date <= CURRENT_DATE + ($2 || ' days')::interval
         AND end_date >= CURRENT_DATE
       ORDER BY end_date`,
      [clubId, String(withinDays)],
    );
    return result.rows;
  }

  async findPendingSignatures(
    clubId: string,
    olderThanDays: number,
  ): Promise<ContractRow[]> {
    const result = await this.db.query<ContractRow>(
      `SELECT * FROM contracts
       WHERE club_id = $1
         AND status = 'sent_for_signature'
         AND updated_at <= now() - ($2 || ' days')::interval
       ORDER BY updated_at`,
      [clubId, String(olderThanDays)],
    );
    return result.rows;
  }
}
