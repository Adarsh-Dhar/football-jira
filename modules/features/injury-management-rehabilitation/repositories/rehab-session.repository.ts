import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedInjuryName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface RehabSessionRow {
  id: string;
  club_id: string;
  rehab_plan_id: string;
  scheduled_at: string | Date;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  rehab_plan_name?: string | null;
  player_name?: string | null;
  injury_occurred_on?: string | Date | null;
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

export function toRehabSession(row: RehabSessionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    rehabPlanId: row.rehab_plan_id,
    scheduledAt: iso(row.scheduled_at),
    status: row.status,
    rehabPlanName: row.rehab_plan_name ?? undefined,
    playerName: joinedPlayerName(row),
    injuryName: joinedInjuryName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RehabSession = ReturnType<typeof toRehabSession>;

export interface RehabSessionListOptions {
    status?: string;
    rehabPlanId?: string;
    page: number;
    limit: number;
}

export class RehabSessionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    rehabPlanId: string;
    scheduledAt: string | Date;
  }): Promise<RehabSessionRow> {
    const result = await this.db.query<RehabSessionRow>(
      `INSERT INTO injury_rehab_sessions
         (club_id, rehab_plan_id, scheduled_at)
       VALUES ($1, $2, $3::timestamptz)
       RETURNING *`,
      [
input.clubId,
      input.rehabPlanId,
      input.scheduledAt
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create rehabSession");
    }
    return row;
  }

  async findById(
    clubId: string,
    rehabSessionId: string,
  ): Promise<RehabSessionRow | null> {
    const result = await this.db.query<RehabSessionRow>(
      `SELECT x.*, rp.title AS rehab_plan_name, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_rehab_sessions x
       LEFT JOIN injury_rehab_plans rp
           ON rp.club_id = x.club_id AND rp.id = x.rehab_plan_id
         LEFT JOIN injury_injuries ij
           ON ij.club_id = rp.club_id AND ij.id = rp.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, rehabSessionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RehabSessionListOptions,
  ): Promise<{ rows: RehabSessionRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.rehabPlanId) {
      params.push(options.rehabPlanId);
      conditions.push(`x.rehab_plan_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RehabSessionRow>(
        `SELECT x.*, rp.title AS rehab_plan_name, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_rehab_sessions x
         LEFT JOIN injury_rehab_plans rp
           ON rp.club_id = x.club_id AND rp.id = x.rehab_plan_id
         LEFT JOIN injury_injuries ij
           ON ij.club_id = rp.club_id AND ij.id = rp.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
         WHERE ${where}
         ORDER BY x.scheduled_at DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_rehab_sessions x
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
    rehabSessionId: string,
    fields: {
    rehabPlanId?: string | null;
    scheduledAt?: string | Date | null;
    status?: string | null;
    },
  ): Promise<RehabSessionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, rehabSessionId];

    if (fields.rehabPlanId !== undefined) {
      params.push(fields.rehabPlanId);
      sets.push(`rehab_plan_id = $${params.length}`);
    }
    if (fields.scheduledAt !== undefined) {
      params.push(fields.scheduledAt);
      sets.push(`scheduled_at = $${params.length}::timestamptz`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, rehabSessionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<RehabSessionRow>(
      `UPDATE injury_rehab_sessions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
