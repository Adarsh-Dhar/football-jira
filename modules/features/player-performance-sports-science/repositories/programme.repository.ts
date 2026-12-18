import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface ProgrammeRow {
  id: string;
  club_id: string;
  player_id: string | null;
  title: string;
  start_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name: string | null;
}

export interface ProgrammeListOptions {
  status?: string;
  playerId?: string;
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
  return text ? text.slice(0, 10) : null;
}

export function toProgramme(row: ProgrammeRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    playerName: joinedPlayerName(row),
    title: row.title,
    startOn: isoDate(row.start_on) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Programme = ReturnType<typeof toProgramme>;

export class ProgrammeRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId?: string;
    title: string;
    startOn?: string;
  }): Promise<ProgrammeRow> {
    const result = await this.db.query<ProgrammeRow>(
      `INSERT INTO perf_programmes
         (club_id, player_id, title, start_on)
       VALUES ($1, $2, $3, $4::date)
       RETURNING *`,
      [
        input.clubId,
        input.playerId ?? null,
        input.title,
        input.startOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create programme");
    }
    return row;
  }

  async findById(
    clubId: string,
    programmeId: string,
  ): Promise<ProgrammeRow | null> {
    const result = await this.db.query<ProgrammeRow>(
      `SELECT p.*, pp.full_name AS player_name
       FROM perf_programmes p
       LEFT JOIN squad_players pp
             ON pp.club_id = p.club_id AND pp.id = p.player_id
       WHERE p.club_id = $1 AND p.id = $2`,
      [clubId, programmeId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ProgrammeListOptions,
  ): Promise<{ rows: ProgrammeRow[]; total: number }> {
    const conditions = ["p.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("p.status = ?", options.status);
    }
    if (options.playerId) {
      add("p.player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ProgrammeRow>(
        `SELECT p.*, pp.full_name AS player_name
         FROM perf_programmes p
         LEFT JOIN squad_players pp
               ON pp.club_id = p.club_id AND pp.id = p.player_id
         WHERE ${where}
         ORDER BY p.start_on DESC NULLS LAST, p.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM perf_programmes p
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
    programmeId: string,
    fields: {
      playerId?: string | null;
      title?: string;
      startOn?: string | null;
      status?: string;
    },
  ): Promise<ProgrammeRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, programmeId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.startOn !== undefined) {
      params.push(fields.startOn);
      sets.push(`start_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, programmeId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ProgrammeRow>(
      `UPDATE perf_programmes
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
