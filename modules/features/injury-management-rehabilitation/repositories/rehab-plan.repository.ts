import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedInjuryName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface RehabPlanRow {
  id: string;
  club_id: string;
  injury_id: string;
  title: string;
  owner_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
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

export function toRehabPlan(row: RehabPlanRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    injuryId: row.injury_id,
    title: row.title,
    ownerId: row.owner_id,
    status: row.status,
    playerName: joinedPlayerName(row),
    injuryName: joinedInjuryName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type RehabPlan = ReturnType<typeof toRehabPlan>;

export interface RehabPlanListOptions {
    status?: string;
    injuryId?: string;
    page: number;
    limit: number;
}

export class RehabPlanRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    injuryId: string;
    title: string;
    ownerId?: string | null;
  }): Promise<RehabPlanRow> {
    const result = await this.db.query<RehabPlanRow>(
      `INSERT INTO injury_rehab_plans
         (club_id, injury_id, title, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
input.clubId,
      input.injuryId,
      input.title,
      input.ownerId
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create rehabPlan");
    }
    return row;
  }

  async findById(
    clubId: string,
    rehabPlanId: string,
  ): Promise<RehabPlanRow | null> {
    const result = await this.db.query<RehabPlanRow>(
      `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_rehab_plans x
       LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, rehabPlanId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RehabPlanListOptions,
  ): Promise<{ rows: RehabPlanRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.injuryId) {
      params.push(options.injuryId);
      conditions.push(`x.injury_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RehabPlanRow>(
        `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_rehab_plans x
         LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
         WHERE ${where}
         ORDER BY x.created_at DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_rehab_plans x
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
    rehabPlanId: string,
    fields: {
    injuryId?: string | null;
    title?: string | null;
    ownerId?: string | null;
    status?: string | null;
    },
  ): Promise<RehabPlanRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, rehabPlanId];

    if (fields.injuryId !== undefined) {
      params.push(fields.injuryId);
      sets.push(`injury_id = $${params.length}`);
    }
    if (fields.title !== undefined) {
      params.push(fields.title);
      sets.push(`title = $${params.length}`);
    }
    if (fields.ownerId !== undefined) {
      params.push(fields.ownerId);
      sets.push(`owner_id = $${params.length}`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, rehabPlanId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<RehabPlanRow>(
      `UPDATE injury_rehab_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
