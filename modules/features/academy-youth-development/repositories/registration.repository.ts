import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface RegistrationRow {
  id: string;
  club_id: string;
  player_id: string;
  season: string;
  category: string;
  status: string;
  submitted_at: string | Date | null;
  approved_by: string | null;
  approved_at: string | Date | null;
  rejection_reason: string | null;
  fee_amount: string | number | null;
  fee_status: string;
  competition_id: string | null;
  details: unknown;
  created_at: string | Date;
  updated_at: string | Date;
  player_first_name?: string | null;
  player_last_name?: string | null;
}

export interface RegistrationListOptions {
  playerId?: string;
  status?: string;
  season?: string;
  category?: string;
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

function parseJson(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function toRegistration(row: RegistrationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    playerName: row.player_first_name ? `${row.player_first_name} ${row.player_last_name ?? ""}`.trim() : undefined,
    season: row.season,
    category: row.category,
    status: row.status,
    submittedAt: iso(row.submitted_at) ?? undefined,
    approvedBy: row.approved_by ?? undefined,
    approvedAt: iso(row.approved_at) ?? undefined,
    rejectionReason: row.rejection_reason ?? undefined,
    feeAmount:
      row.fee_amount === null || row.fee_amount === undefined
        ? undefined
        : Number(row.fee_amount),
    feeStatus: row.fee_status,
    competitionId: row.competition_id ?? undefined,
    details: parseJson(row.details),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Registration = ReturnType<typeof toRegistration>;

export class RegistrationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    season: string;
    category: string;
    competitionId?: string;
    details?: unknown;
    feeAmount?: number;
  }): Promise<RegistrationRow> {
    const result = await this.db.query<RegistrationRow>(
      `INSERT INTO registrations
         (club_id, player_id, season, category, competition_id,
          details, fee_amount)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.season,
        input.category,
        input.competitionId ?? null,
        input.details === undefined
          ? null
          : JSON.stringify(input.details),
        input.feeAmount ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create registration");
    }
    return row;
  }

  async findById(
    clubId: string,
    registrationId: string,
  ): Promise<RegistrationRow | null> {
    const result = await this.db.query<RegistrationRow>(
      `SELECT * FROM registrations
       WHERE club_id = $1 AND id = $2`,
      [clubId, registrationId],
    );
    return result.rows[0] ?? null;
  }

  async findByPlayerSeasonCategory(
    clubId: string,
    playerId: string,
    season: string,
    category: string,
  ): Promise<RegistrationRow | null> {
    const result = await this.db.query<RegistrationRow>(
      `SELECT * FROM registrations
       WHERE club_id = $1 AND player_id = $2
         AND season = $3 AND category = $4`,
      [clubId, playerId, season, category],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RegistrationListOptions,
  ): Promise<{ rows: RegistrationRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("r.player_id = ?", options.playerId);
    }
    if (options.status) {
      add("r.status = ?", options.status);
    }
    if (options.season) {
      add("r.season = ?", options.season);
    }
    if (options.category) {
      add("r.category = ?", options.category);
    }
    if (options.search) {
      params.push(options.search);
      conditions.push(
        `EXISTS (
           SELECT 1 FROM academy_players p
           WHERE p.id = r.player_id
             AND (p.first_name ILIKE $${params.length}
                  OR p.last_name ILIKE $${params.length}
                  OR (p.first_name || ' ' || p.last_name) ILIKE $${params.length})
         )`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RegistrationRow>(
        `SELECT r.*, ap.first_name AS player_first_name, ap.last_name AS player_last_name
         FROM registrations r
         LEFT JOIN academy_players ap
               ON ap.club_id = r.club_id AND ap.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM registrations r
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
    registrationId: string,
    fields: {
      season?: string;
      category?: string;
      status?: string;
      submittedAt?: string | null;
      approvedBy?: string | null;
      approvedAt?: string | null;
      rejectionReason?: string | null;
      feeAmount?: number | null;
      feeStatus?: string;
      competitionId?: string | null;
      details?: unknown;
    },
  ): Promise<RegistrationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, registrationId];

    const push = (column: string, value: unknown, cast = "") => {
      params.push(value);
      sets.push(`${column} = $${params.length}${cast}`);
    };

    if (fields.season !== undefined) {
      push("season", fields.season);
    }
    if (fields.category !== undefined) {
      push("category", fields.category);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.submittedAt !== undefined) {
      push("submitted_at", fields.submittedAt);
    }
    if (fields.approvedBy !== undefined) {
      push("approved_by", fields.approvedBy);
    }
    if (fields.approvedAt !== undefined) {
      push("approved_at", fields.approvedAt);
    }
    if (fields.rejectionReason !== undefined) {
      push("rejection_reason", fields.rejectionReason);
    }
    if (fields.feeAmount !== undefined) {
      push("fee_amount", fields.feeAmount);
    }
    if (fields.feeStatus !== undefined) {
      push("fee_status", fields.feeStatus);
    }
    if (fields.competitionId !== undefined) {
      push("competition_id", fields.competitionId);
    }
    if (fields.details !== undefined) {
      push(
        "details",
        fields.details === null
          ? null
          : JSON.stringify(fields.details),
        "::jsonb",
      );
    }

    if (sets.length === 0) {
      return this.findById(clubId, registrationId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<RegistrationRow>(
      `UPDATE registrations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async countExpiring(
    clubId: string,
    season: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM registrations
       WHERE club_id = $1 AND season = $2
         AND status IN ('approved', 'submitted', 'under_review')`,
      [clubId, season],
    );
    return Number(result.rows[0]?.count ?? 0);
  }
}
