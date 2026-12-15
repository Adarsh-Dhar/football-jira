import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MatchweekSignoffRow {
  id: string;
  club_id: string;
  matchweek_id: string;
  department: string;
  status: string;
  notes: string | null;
  decided_by: string | null;
  decided_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toMatchweekSignoff(row: MatchweekSignoffRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    matchweekId: row.matchweek_id,
    department: row.department,
    status: row.status,
    notes: row.notes ?? undefined,
    decidedBy: row.decided_by ?? undefined,
    decidedAt: iso(row.decided_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MatchweekSignoff = ReturnType<typeof toMatchweekSignoff>;

export class MatchweekSignoffRepository {
  constructor(private readonly db: SqlClient) {}

  async list(
    clubId: string,
    matchweekId: string,
  ): Promise<MatchweekSignoffRow[]> {
    const result = await this.db.query<MatchweekSignoffRow>(
      `SELECT * FROM fixt_matchweek_signoffs
       WHERE club_id = $1 AND matchweek_id = $2
       ORDER BY department`,
      [clubId, matchweekId],
    );
    return result.rows;
  }

  async findByDepartment(
    clubId: string,
    matchweekId: string,
    department: string,
  ): Promise<MatchweekSignoffRow | null> {
    const result = await this.db.query<MatchweekSignoffRow>(
      `SELECT * FROM fixt_matchweek_signoffs
       WHERE club_id = $1 AND matchweek_id = $2 AND department = $3`,
      [clubId, matchweekId, department],
    );
    return result.rows[0] ?? null;
  }

  async create(input: {
    clubId: string;
    matchweekId: string;
    department: string;
    status: string;
    notes?: string;
    decidedBy?: string;
  }): Promise<MatchweekSignoffRow> {
    const result = await this.db.query<MatchweekSignoffRow>(
      `INSERT INTO fixt_matchweek_signoffs
         (club_id, matchweek_id, department, status, notes, decided_by, decided_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.matchweekId,
        input.department,
        input.status,
        input.notes ?? null,
        input.decidedBy ?? null,
        input.status === "pending" ? null : new Date().toISOString(),
      ],
    );
    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create matchweek sign-off");
    }
    return row;
  }

  async update(
    clubId: string,
    signoffId: string,
    fields: {
      status?: string;
      notes?: string | null;
      decidedBy?: string | null;
      decidedAt?: string | null;
    },
  ): Promise<MatchweekSignoffRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, signoffId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.notes !== undefined) {
      push("notes", fields.notes);
    }
    if (fields.decidedBy !== undefined) {
      push("decided_by", fields.decidedBy);
    }
    if (fields.decidedAt !== undefined) {
      push("decided_at", fields.decidedAt);
    }

    if (sets.length === 0) {
      const existing = await this.db.query<MatchweekSignoffRow>(
        `SELECT * FROM fixt_matchweek_signoffs
         WHERE club_id = $1 AND id = $2`,
        [clubId, signoffId],
      );
      return existing.rows[0] ?? null;
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MatchweekSignoffRow>(
      `UPDATE fixt_matchweek_signoffs
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
