import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedInjuryName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface MilestoneRow {
  id: string;
  club_id: string;
  injury_id: string;
  title: string;
  target_on: string | Date | null;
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

export function toMilestone(row: MilestoneRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    injuryId: row.injury_id,
    title: row.title,
    targetOn: isoDate(row.target_on),
    status: row.status,
    playerName: joinedPlayerName(row),
    injuryName: joinedInjuryName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Milestone = ReturnType<typeof toMilestone>;

export interface MilestoneListOptions {
    status?: string;
    injuryId?: string;
    page: number;
    limit: number;
}

export class MilestoneRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    injuryId: string;
    title: string;
    targetOn?: string | Date | null;
  }): Promise<MilestoneRow> {
    const result = await this.db.query<MilestoneRow>(
      `INSERT INTO injury_milestones
         (club_id, injury_id, title, target_on)
       VALUES ($1, $2, $3, $4::date)
       RETURNING *`,
      [
input.clubId,
      input.injuryId,
      input.title,
      input.targetOn
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create milestone");
    }
    return row;
  }

  async findById(
    clubId: string,
    milestoneId: string,
  ): Promise<MilestoneRow | null> {
    const result = await this.db.query<MilestoneRow>(
      `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_milestones x
       LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, milestoneId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MilestoneListOptions,
  ): Promise<{ rows: MilestoneRow[]; total: number }> {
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
      this.db.query<MilestoneRow>(
        `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_milestones x
         LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
         WHERE ${where}
         ORDER BY x.target_on DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_milestones x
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
    milestoneId: string,
    fields: {
    injuryId?: string | null;
    title?: string | null;
    targetOn?: string | Date | null;
    status?: string | null;
    },
  ): Promise<MilestoneRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, milestoneId];

    if (fields.injuryId !== undefined) {
      params.push(fields.injuryId);
      sets.push(`injury_id = $${params.length}`);
    }
    if (fields.title !== undefined) {
      params.push(fields.title);
      sets.push(`title = $${params.length}`);
    }
    if (fields.targetOn !== undefined) {
      params.push(fields.targetOn);
      sets.push(`target_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, milestoneId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<MilestoneRow>(
      `UPDATE injury_milestones
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
