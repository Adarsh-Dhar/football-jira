import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RegistrationRow {
  id: string;
  club_id: string;
  title: string;
  player_id: string | null;
  player_name?: string | null;
  competition: string | null;
  due_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RegistrationListOptions {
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

function optIso(value: string | Date | null | undefined): string | undefined {
  return iso(value) ?? undefined;
}

export function toRegistration(row: RegistrationRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    playerId: optIso(row.player_id),
    playerName: row.player_name ?? undefined,
    competition: optIso(row.competition),
    dueOn: optIso(row.due_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Registration = ReturnType<typeof toRegistration>;

export class RegistrationRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    playerId?: string;
    competition?: string;
    dueOn?: string;
  }): Promise<RegistrationRow> {
    const result = await this.db.query<RegistrationRow>(
      `INSERT INTO ctr_registrations
         (club_id, title, player_id, competition, due_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId ?? null,
        input.competition ?? null,
        input.dueOn ?? null,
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
      `SELECT r.*, p.full_name AS player_name
       FROM ctr_registrations r
       LEFT JOIN squad_players p
         ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, registrationId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RegistrationListOptions,
  ): Promise<{ rows: RegistrationRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<RegistrationRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM ctr_registrations r
         LEFT JOIN squad_players p
           ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_registrations r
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
      title?: string;
      playerId?: string;
      competition?: string;
      dueOn?: string;
      status?: string;
    },
  ): Promise<RegistrationRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, registrationId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.competition !== undefined) {
      push("competition", fields.competition);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, registrationId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<RegistrationRow>(
      `UPDATE ctr_registrations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
