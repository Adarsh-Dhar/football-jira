import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SquadRow {
  id: string;
  club_id: string;
  name: string;
  season: string;
  squad_type: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SquadListOptions {
  status?: string;
  squadType?: string;
  season?: string;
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

export function toSquad(row: SquadRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name,
    season: row.season,
    squadType: row.squad_type ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Squad = ReturnType<typeof toSquad>;

export class SquadRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    season: string;
    squadType?: string;
    status?: string;
  }): Promise<SquadRow> {
    const result = await this.db.query<SquadRow>(
      `INSERT INTO squad_squads
         (club_id, name, season, squad_type, status)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'active'))
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.season,
        input.squadType ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create squad");
    }
    return row;
  }

  async findById(
    clubId: string,
    squadId: string,
  ): Promise<SquadRow | null> {
    const result = await this.db.query<SquadRow>(
      `SELECT * FROM squad_squads
       WHERE club_id = $1 AND id = $2`,
      [clubId, squadId],
    );
    return result.rows[0] ?? null;
  }

  async findByNameAndSeason(
    clubId: string,
    name: string,
    season: string,
  ): Promise<SquadRow | null> {
    const result = await this.db.query<SquadRow>(
      `SELECT * FROM squad_squads
       WHERE club_id = $1 AND name = $2 AND season = $3
       LIMIT 1`,
      [clubId, name, season],
    );
    return result.rows[0] ?? null;
  }

  async findActiveByName(
    clubId: string,
    name: string,
  ): Promise<SquadRow | null> {
    const result = await this.db.query<SquadRow>(
      `SELECT * FROM squad_squads
       WHERE club_id = $1 AND name = $2 AND status = 'active'
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, name],
    );
    return result.rows[0] ?? null;
  }

  async findLatestActiveByType(
    clubId: string,
    squadType: string,
  ): Promise<SquadRow | null> {
    const result = await this.db.query<SquadRow>(
      `SELECT * FROM squad_squads
       WHERE club_id = $1 AND squad_type = $2 AND status = 'active'
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, squadType],
    );
    return result.rows[0] ?? null;
  }

  async findLatestActive(
    clubId: string,
  ): Promise<SquadRow | null> {
    const result = await this.db.query<SquadRow>(
      `SELECT * FROM squad_squads
       WHERE club_id = $1 AND status = 'active'
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SquadListOptions,
  ): Promise<{ rows: SquadRow[]; total: number }> {
    const conditions = ["s.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("s.status = ?", options.status);
    }
    if (options.squadType) {
      add("s.squad_type = ?", options.squadType);
    }
    if (options.season) {
      add("s.season = ?", options.season);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SquadRow>(
        `SELECT s.* FROM squad_squads s
         WHERE ${where}
         ORDER BY s.season DESC, s.name
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_squads s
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
    squadId: string,
    fields: {
      name?: string;
      season?: string;
      squadType?: string | null;
      status?: string;
    },
  ): Promise<SquadRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, squadId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.season !== undefined) {
      push("season", fields.season);
    }
    if (fields.squadType !== undefined) {
      push("squad_type", fields.squadType);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, squadId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SquadRow>(
      `UPDATE squad_squads
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
