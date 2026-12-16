import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface LoanRow {
  id: string;
  club_id: string;
  title: string;
  player_id: string | null;
  player_name?: string | null;
  other_club: string | null;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface LoanListOptions {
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

export function toLoan(row: LoanRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    playerId: optIso(row.player_id),
    playerName: row.player_name ?? undefined,
    otherClub: optIso(row.other_club),
    startsOn: optIso(row.starts_on),
    endsOn: optIso(row.ends_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Loan = ReturnType<typeof toLoan>;

export class LoanRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    playerId?: string;
    otherClub?: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<LoanRow> {
    const result = await this.db.query<LoanRow>(
      `INSERT INTO ctr_loans
         (club_id, title, player_id, other_club, starts_on, ends_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId ?? null,
        input.otherClub ?? null,
        input.startsOn ?? null,
        input.endsOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create loan");
    }
    return row;
  }

  async findById(
    clubId: string,
    loanId: string,
  ): Promise<LoanRow | null> {
    const result = await this.db.query<LoanRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM ctr_loans r
       LEFT JOIN squad_players p
         ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, loanId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: LoanListOptions,
  ): Promise<{ rows: LoanRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<LoanRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM ctr_loans r
         LEFT JOIN squad_players p
           ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_loans r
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
    loanId: string,
    fields: {
      title?: string;
      playerId?: string;
      otherClub?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<LoanRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, loanId];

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
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.endsOn !== undefined) {
      push("ends_on", fields.endsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, loanId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<LoanRow>(
      `UPDATE ctr_loans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
