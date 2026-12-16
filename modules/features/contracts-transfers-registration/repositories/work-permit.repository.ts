import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface WorkPermitRow {
  id: string;
  club_id: string;
  title: string;
  player_id: string | null;
  player_name?: string | null;
  permit_type: string | null;
  expires_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface WorkPermitListOptions {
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

export function toWorkPermit(row: WorkPermitRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    playerId: optIso(row.player_id),
    playerName: row.player_name ?? undefined,
    permitType: optIso(row.permit_type),
    expiresOn: optIso(row.expires_on),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type WorkPermit = ReturnType<typeof toWorkPermit>;

export class WorkPermitRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    playerId?: string;
    permitType?: string;
    expiresOn?: string;
  }): Promise<WorkPermitRow> {
    const result = await this.db.query<WorkPermitRow>(
      `INSERT INTO ctr_work_permits
         (club_id, title, player_id, permit_type, expires_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.playerId ?? null,
        input.permitType ?? null,
        input.expiresOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create workpermit");
    }
    return row;
  }

  async findById(
    clubId: string,
    workPermitId: string,
  ): Promise<WorkPermitRow | null> {
    const result = await this.db.query<WorkPermitRow>(
      `SELECT r.*, p.full_name AS player_name
       FROM ctr_work_permits r
       LEFT JOIN squad_players p
         ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, workPermitId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: WorkPermitListOptions,
  ): Promise<{ rows: WorkPermitRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<WorkPermitRow>(
        `SELECT r.*, p.full_name AS player_name
         FROM ctr_work_permits r
         LEFT JOIN squad_players p
           ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_work_permits r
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
    workPermitId: string,
    fields: {
      title?: string;
      playerId?: string;
      permitType?: string;
      expiresOn?: string;
      status?: string;
    },
  ): Promise<WorkPermitRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, workPermitId];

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
    if (fields.permitType !== undefined) {
      push("permit_type", fields.permitType);
    }
    if (fields.expiresOn !== undefined) {
      push("expires_on", fields.expiresOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, workPermitId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<WorkPermitRow>(
      `UPDATE ctr_work_permits
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
