import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SquadCalendarRow {
  id: string;
  club_id: string;
  player_id: string;
  title: string;
  starts_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SquadCalendarListOptions {
  playerId?: string;
  from?: string;
  to?: string;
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

export function toSquadCalendar(row: SquadCalendarRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    title: row.title,
    startsAt: iso(row.starts_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SquadCalendar = ReturnType<typeof toSquadCalendar>;

export class SquadCalendarRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    title: string;
    startsAt?: string;
  }): Promise<SquadCalendarRow> {
    const result = await this.db.query<SquadCalendarRow>(
      `INSERT INTO squad_calendars
         (club_id, player_id, title, starts_at)
       VALUES ($1, $2, $3, $4::timestamptz)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.title,
        input.startsAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create calendar entry");
    }
    return row;
  }

  async findById(
    clubId: string,
    entryId: string,
  ): Promise<SquadCalendarRow | null> {
    const result = await this.db.query<SquadCalendarRow>(
      `SELECT * FROM squad_calendars
       WHERE club_id = $1 AND id = $2`,
      [clubId, entryId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SquadCalendarListOptions,
  ): Promise<{ rows: SquadCalendarRow[]; total: number }> {
    const conditions = ["c.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("c.player_id = ?", options.playerId);
    }
    if (options.from) {
      add("c.starts_at >= ?::timestamptz", options.from);
    }
    if (options.to) {
      add("c.starts_at <= ?::timestamptz", options.to);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(`c.title ILIKE $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SquadCalendarRow>(
        `SELECT c.* FROM squad_calendars c
         WHERE ${where}
         ORDER BY c.starts_at ASC NULLS LAST, c.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM squad_calendars c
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
    entryId: string,
    fields: {
      title?: string;
      startsAt?: string | null;
    },
  ): Promise<SquadCalendarRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, entryId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.startsAt !== undefined) {
      push("starts_at", fields.startsAt);
      sets[sets.length - 1] = sets[sets.length - 1]! + "::timestamptz";
    }

    if (sets.length === 0) {
      return this.findById(clubId, entryId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SquadCalendarRow>(
      `UPDATE squad_calendars
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
