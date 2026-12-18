import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface IncidentsRow {
  id: string;
  club_id: string;
  player_id: string;
  category_id: string;
  occurred_on: string;
  description: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  category_name?: string | null;
}

export interface IncidentsListOptions {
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

export function toIncidents(row: IncidentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: row.player_name ?? undefined,
    categoryName: row.category_name ?? undefined,
    categoryId: row.category_id ?? undefined,
    occurredOn: row.occurred_on ?? undefined,
    description: row.description ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Incidents = ReturnType<typeof toIncidents>;

export class IncidentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    categoryId: string;
    occurredOn: string;
    description?: string;
  }): Promise<IncidentsRow> {
    const result = await this.db.query<IncidentsRow>(
      `INSERT INTO disc_incidents
         (club_id, player_id, category_id, occurred_on, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.categoryId,
        input.occurredOn,
        input.description,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create incidents record");
    }
    return row;
  }

  async findById(
    clubId: string,
    incidentsId: string,
  ): Promise<IncidentsRow | null> {
    const result = await this.db.query<IncidentsRow>(
      `SELECT r.*, p.full_name AS player_name, cat.name AS category_name
       FROM disc_incidents r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       LEFT JOIN disc_categories cat
             ON cat.club_id = r.club_id AND cat.id = r.category_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, incidentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: IncidentsListOptions,
  ): Promise<{ rows: IncidentsRow[]; total: number }> {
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
      this.db.query<IncidentsRow>(
        `SELECT r.*, p.full_name AS player_name, cat.name AS category_name
         FROM disc_incidents r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.player_id
         LEFT JOIN disc_categories cat
               ON cat.club_id = r.club_id AND cat.id = r.category_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM disc_incidents r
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
    incidentsId: string,
    fields: {
      playerId?: string;
      categoryId?: string;
      occurredOn?: string;
      description?: string;
      status?: string;
    },
  ): Promise<IncidentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, incidentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.categoryId !== undefined) {
      push("category_id", fields.categoryId);
    }
    if (fields.occurredOn !== undefined) {
      push("occurred_on", fields.occurredOn);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, incidentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<IncidentsRow>(
      `UPDATE disc_incidents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
