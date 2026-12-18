import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SquadPlansRow {
  id: string;
  club_id: string;
  title: string;
  season_id: string | null;
  position: string | null;
  notes: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  season_name?: string | null;
}

export interface SquadPlansListOptions {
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

export function toSquadPlans(row: SquadPlansRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    seasonId: row.season_id ?? undefined,
    position: row.position ?? undefined,
    notes: row.notes ?? undefined,
    seasonName: row.season_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SquadPlans = ReturnType<typeof toSquadPlans>;

export class SquadPlansRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    seasonId?: string;
    position?: string;
    notes?: string;
  }): Promise<SquadPlansRow> {
    const result = await this.db.query<SquadPlansRow>(
      `INSERT INTO season_squad_plans
         (club_id, title, season_id, position, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.seasonId,
        input.position,
        input.notes,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create squad-plans record");
    }
    return row;
  }

  async findById(
    clubId: string,
    squad_plansId: string,
  ): Promise<SquadPlansRow | null> {
    const result = await this.db.query<SquadPlansRow>(
      `SELECT r.*, se.title AS season_name
       FROM season_squad_plans r
       LEFT JOIN season_seasons se
             ON se.club_id = r.club_id AND se.id = r.season_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, squad_plansId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SquadPlansListOptions,
  ): Promise<{ rows: SquadPlansRow[]; total: number }> {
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
      this.db.query<SquadPlansRow>(
        `SELECT r.*, se.title AS season_name
         FROM season_squad_plans r
       LEFT JOIN season_seasons se
                      ON se.club_id = r.club_id AND se.id = r.season_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM season_squad_plans r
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
    squad_plansId: string,
    fields: {
      title?: string;
      seasonId?: string;
      position?: string;
      notes?: string;
      status?: string;
    },
  ): Promise<SquadPlansRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, squad_plansId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.seasonId !== undefined) {
      push("season_id", fields.seasonId);
    }
    if (fields.position !== undefined) {
      push("position", fields.position);
    }
    if (fields.notes !== undefined) {
      push("notes", fields.notes);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, squad_plansId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SquadPlansRow>(
      `UPDATE season_squad_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
