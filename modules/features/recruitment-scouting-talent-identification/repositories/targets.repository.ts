import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TargetsRow {
  id: string;
  club_id: string;
  title: string;
  position: string | null;
  current_club: string | null;
  provider_ref: string | null;
  squad_player_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  player_name?: string | null;
}

export interface TargetsListOptions {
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

export function toTargets(row: TargetsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    position: row.position ?? undefined,
    currentClub: row.current_club ?? undefined,
    providerRef: row.provider_ref ?? undefined,
    squadPlayerId: row.squad_player_id ?? undefined,
    playerName: row.player_name ?? row.title ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Targets = ReturnType<typeof toTargets>;

export class TargetsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    position?: string;
    currentClub?: string;
    providerRef?: string;
  }): Promise<TargetsRow> {
    const result = await this.db.query<TargetsRow>(
      `INSERT INTO recruit_targets
         (club_id, title, position, current_club, provider_ref)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.position,
        input.currentClub,
        input.providerRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create targets record");
    }
    return row;
  }

  async findById(
    clubId: string,
    targetsId: string,
  ): Promise<TargetsRow | null> {
    const result = await this.db.query<TargetsRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM recruit_targets r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.squad_player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, targetsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TargetsListOptions,
  ): Promise<{ rows: TargetsRow[]; total: number }> {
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
      this.db.query<TargetsRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM recruit_targets r
         LEFT JOIN squad_players p
               ON p.club_id = r.club_id AND p.id = r.squad_player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_targets r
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
    targetsId: string,
    fields: {
      title?: string;
      position?: string;
      currentClub?: string;
      providerRef?: string;
      squadPlayerId?: string | null;
      status?: string;
    },
  ): Promise<TargetsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, targetsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.position !== undefined) {
      push("position", fields.position);
    }
    if (fields.currentClub !== undefined) {
      push("current_club", fields.currentClub);
    }
    if (fields.providerRef !== undefined) {
      push("provider_ref", fields.providerRef);
    }
    if (fields.squadPlayerId !== undefined) {
      push("squad_player_id", fields.squadPlayerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, targetsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TargetsRow>(
      `UPDATE recruit_targets
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
