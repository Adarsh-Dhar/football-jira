import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SquadPlayerRow {
  id: string;
  club_id: string;
  full_name: string;
  squad_number: number | null;
  position: string | null;
  date_of_birth: string | Date | null;
  nationality: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SquadPlayerListOptions {
  status?: string;
  search?: string;
  squadId?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text === null ? null : text.slice(0, 10);
}

export function toSquadPlayer(row: SquadPlayerRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fullName: row.full_name,
    squadNumber: row.squad_number ?? undefined,
    position: row.position ?? undefined,
    dateOfBirth: isoDate(row.date_of_birth) ?? undefined,
    nationality: row.nationality ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SquadPlayer = ReturnType<typeof toSquadPlayer>;

export class SquadPlayerRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fullName: string;
    squadNumber?: number;
    position?: string;
    dateOfBirth?: string;
    nationality?: string;
    status?: string;
  }): Promise<SquadPlayerRow> {
    const result = await this.db.query<SquadPlayerRow>(
      `INSERT INTO squad_players
         (club_id, full_name, squad_number, position,
          date_of_birth, nationality, status)
       VALUES ($1, $2, $3, $4, $5::date, $6,
               COALESCE($7, 'active'))
       RETURNING *`,
      [
        input.clubId,
        input.fullName,
        input.squadNumber ?? null,
        input.position ?? null,
        input.dateOfBirth ?? null,
        input.nationality ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create squad player");
    }
    return row;
  }

  async findById(
    clubId: string,
    playerId: string,
  ): Promise<SquadPlayerRow | null> {
    const result = await this.db.query<SquadPlayerRow>(
      `SELECT * FROM squad_players
       WHERE club_id = $1 AND id = $2`,
      [clubId, playerId],
    );
    return result.rows[0] ?? null;
  }

  async findBySquadNumber(
    clubId: string,
    squadNumber: number,
  ): Promise<SquadPlayerRow | null> {
    const result = await this.db.query<SquadPlayerRow>(
      `SELECT * FROM squad_players
       WHERE club_id = $1 AND squad_number = $2
       LIMIT 1`,
      [clubId, squadNumber],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SquadPlayerListOptions,
  ): Promise<{ rows: SquadPlayerRow[]; total: number }> {
    const conditions = ["p.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("p.status = ?", options.status);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`p.full_name ILIKE $${params.length}`);
    }
    if (options.squadId) {
      // Players with an active membership in the given squad.
      params.push(options.squadId);
      conditions.push(
        `EXISTS (
           SELECT 1 FROM squad_memberships m
           WHERE m.club_id = p.club_id AND m.player_id = p.id
             AND m.squad_id = $${params.length} AND m.status = 'active'
         )`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SquadPlayerRow>(
        `SELECT p.* FROM squad_players p
         WHERE ${where}
         ORDER BY p.full_name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_players p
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
    playerId: string,
    fields: {
      fullName?: string;
      squadNumber?: number | null;
      position?: string | null;
      dateOfBirth?: string | null;
      nationality?: string | null;
      status?: string;
    },
  ): Promise<SquadPlayerRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, playerId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fullName !== undefined) {
      push("full_name", fields.fullName);
    }
    if (fields.squadNumber !== undefined) {
      push("squad_number", fields.squadNumber);
    }
    if (fields.position !== undefined) {
      push("position", fields.position);
    }
    if (fields.dateOfBirth !== undefined) {
      push("date_of_birth", fields.dateOfBirth);
      // Re-tag the last SET clause as a date cast.
      sets[sets.length - 1] = sets[sets.length - 1]! + "::date";
    }
    if (fields.nationality !== undefined) {
      push("nationality", fields.nationality);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, playerId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SquadPlayerRow>(
      `UPDATE squad_players
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
