import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SanctionsRow {
  id: string;
  club_id: string;
  incident_id: string;
  sanction_type: string;
  proposed_amount: number | null;
  currency: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface SanctionsListOptions {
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

export function toSanctions(row: SanctionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    incidentId: row.incident_id ?? undefined,
    playerName: row.player_name ?? undefined,
    sanctionType: row.sanction_type ?? undefined,
    proposedAmount: row.proposed_amount == null ? undefined : Number(row.proposed_amount),
    currency: row.currency ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Sanctions = ReturnType<typeof toSanctions>;

export class SanctionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    incidentId: string;
    sanctionType: string;
    proposedAmount?: number;
    currency?: string;
  }): Promise<SanctionsRow> {
    const result = await this.db.query<SanctionsRow>(
      `INSERT INTO disc_sanctions
         (club_id, incident_id, sanction_type, proposed_amount, currency)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.incidentId,
        input.sanctionType,
        input.proposedAmount,
        input.currency,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create sanctions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    sanctionsId: string,
  ): Promise<SanctionsRow | null> {
    const result = await this.db.query<SanctionsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM disc_sanctions r
       LEFT JOIN disc_incidents i
             ON i.club_id = r.club_id AND i.id = r.incident_id
       LEFT JOIN squad_players p
             ON p.club_id = i.club_id AND p.id = i.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, sanctionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SanctionsListOptions,
  ): Promise<{ rows: SanctionsRow[]; total: number }> {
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
      this.db.query<SanctionsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM disc_sanctions r
         LEFT JOIN disc_incidents i
               ON i.club_id = r.club_id AND i.id = r.incident_id
         LEFT JOIN squad_players p
               ON p.club_id = i.club_id AND p.id = i.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM disc_sanctions r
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
    sanctionsId: string,
    fields: {
      incidentId?: string;
      sanctionType?: string;
      proposedAmount?: number;
      currency?: string;
      status?: string;
    },
  ): Promise<SanctionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, sanctionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.incidentId !== undefined) {
      push("incident_id", fields.incidentId);
    }
    if (fields.sanctionType !== undefined) {
      push("sanction_type", fields.sanctionType);
    }
    if (fields.proposedAmount !== undefined) {
      push("proposed_amount", fields.proposedAmount);
    }
    if (fields.currency !== undefined) {
      push("currency", fields.currency);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, sanctionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SanctionsRow>(
      `UPDATE disc_sanctions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
