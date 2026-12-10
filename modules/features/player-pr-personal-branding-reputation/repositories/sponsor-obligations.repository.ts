import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SponsorObligationsRow {
  id: string;
  club_id: string;
  player_id: string;
  sponsor: string;
  obligation_type: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SponsorObligationsListOptions {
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

export function toSponsorObligations(row: SponsorObligationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    sponsor: row.sponsor ?? undefined,
    obligationType: row.obligation_type ?? undefined,
    dueOn: row.due_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SponsorObligations = ReturnType<typeof toSponsorObligations>;

export class SponsorObligationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    sponsor: string;
    obligationType?: string;
    dueOn?: string;
  }): Promise<SponsorObligationsRow> {
    const result = await this.db.query<SponsorObligationsRow>(
      `INSERT INTO ppr_sponsor_obligations
         (club_id, player_id, sponsor, obligation_type, due_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.sponsor,
        input.obligationType,
        input.dueOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create sponsor-obligations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    sponsor_obligationsId: string,
  ): Promise<SponsorObligationsRow | null> {
    const result = await this.db.query<SponsorObligationsRow>(
      `SELECT * FROM ppr_sponsor_obligations
       WHERE club_id = $1 AND id = $2`,
      [clubId, sponsor_obligationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SponsorObligationsListOptions,
  ): Promise<{ rows: SponsorObligationsRow[]; total: number }> {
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
      this.db.query<SponsorObligationsRow>(
        `SELECT r.* FROM ppr_sponsor_obligations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_sponsor_obligations r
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
    sponsor_obligationsId: string,
    fields: {
      playerId?: string;
      sponsor?: string;
      obligationType?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<SponsorObligationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, sponsor_obligationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.sponsor !== undefined) {
      push("sponsor", fields.sponsor);
    }
    if (fields.obligationType !== undefined) {
      push("obligation_type", fields.obligationType);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, sponsor_obligationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SponsorObligationsRow>(
      `UPDATE ppr_sponsor_obligations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
