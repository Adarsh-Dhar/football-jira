import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MedicalRequestsRow {
  id: string;
  club_id: string;
  title: string;
  target_id: string | null;
  scheduled_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  target_name?: string | null;
  player_name?: string | null;
}

export interface MedicalRequestsListOptions {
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

export function toMedicalRequests(row: MedicalRequestsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    targetId: row.target_id ?? undefined,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    targetName: row.target_name ?? undefined,
    playerName: row.player_name ?? row.target_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type MedicalRequests = ReturnType<typeof toMedicalRequests>;

export class MedicalRequestsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    targetId?: string;
    scheduledAt?: string;
  }): Promise<MedicalRequestsRow> {
    const result = await this.db.query<MedicalRequestsRow>(
      `INSERT INTO recruit_medical_requests
         (club_id, title, target_id, scheduled_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.targetId,
        input.scheduledAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create medical-requests record");
    }
    return row;
  }

  async findById(
    clubId: string,
    medical_requestsId: string,
  ): Promise<MedicalRequestsRow | null> {
    const result = await this.db.query<MedicalRequestsRow>(
      `SELECT r.*, t.title AS target_name, p.full_name AS player_name
       FROM recruit_medical_requests r
       LEFT JOIN recruit_targets t
             ON t.club_id = r.club_id AND t.id = r.target_id
       LEFT JOIN squad_players p
             ON p.club_id = t.club_id AND p.id = t.squad_player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, medical_requestsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MedicalRequestsListOptions,
  ): Promise<{ rows: MedicalRequestsRow[]; total: number }> {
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
      this.db.query<MedicalRequestsRow>(
        `SELECT r.*, t.title AS target_name, p.full_name AS player_name
         FROM recruit_medical_requests r
         LEFT JOIN recruit_targets t
               ON t.club_id = r.club_id AND t.id = r.target_id
         LEFT JOIN squad_players p
               ON p.club_id = t.club_id AND p.id = t.squad_player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_medical_requests r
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
    medical_requestsId: string,
    fields: {
      title?: string;
      targetId?: string;
      scheduledAt?: string;
      status?: string;
    },
  ): Promise<MedicalRequestsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, medical_requestsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.targetId !== undefined) {
      push("target_id", fields.targetId);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, medical_requestsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MedicalRequestsRow>(
      `UPDATE recruit_medical_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
