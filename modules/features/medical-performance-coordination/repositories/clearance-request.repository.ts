import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ClearanceRequestRow {
  id: string;
  club_id: string;
  subject_id: string;
  request_type: string;
  requested_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join squad_players.
  player_name?: string | null;
}

export interface ClearanceRequestListOptions {
  status?: string;
  subjectId?: string;
  requestType?: string;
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

export function toClearanceRequest(row: ClearanceRequestRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    subjectId: row.subject_id,
    requestType: row.request_type,
    requestedOn:
      row.requested_on instanceof Date
        ? row.requested_on.toISOString().slice(0, 10)
        : row.requested_on
          ? String(row.requested_on).slice(0, 10)
          : undefined,
    status: row.status,
    playerName: row.player_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ClearanceRequest = ReturnType<typeof toClearanceRequest>;

export class ClearanceRequestRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    subjectId: string;
    requestType: string;
    requestedOn?: string;
  }): Promise<ClearanceRequestRow> {
    const result = await this.db.query<ClearanceRequestRow>(
      `INSERT INTO medp_clearance_requests
         (club_id, subject_id, request_type, requested_on)
       VALUES ($1, $2, $3, $4::date)
       RETURNING *`,
      [
        input.clubId,
        input.subjectId,
        input.requestType,
        input.requestedOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create clearance request");
    }
    return row;
  }

  async findById(
    clubId: string,
    requestId: string,
  ): Promise<ClearanceRequestRow | null> {
    const result = await this.db.query<ClearanceRequestRow>(
      `SELECT x.*, p.full_name AS player_name
       FROM medp_clearance_requests x
       LEFT JOIN squad_players p
         ON p.club_id = x.club_id AND p.id = x.subject_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, requestId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ClearanceRequestListOptions,
  ): Promise<{ rows: ClearanceRequestRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("x.status = ?", options.status);
    }
    if (options.subjectId) {
      add("x.subject_id = ?", options.subjectId);
    }
    if (options.requestType) {
      add("x.request_type = ?", options.requestType);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ClearanceRequestRow>(
        `SELECT x.*, p.full_name AS player_name
         FROM medp_clearance_requests x
         LEFT JOIN squad_players p
           ON p.club_id = x.club_id AND p.id = x.subject_id
         WHERE ${where}
         ORDER BY x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_clearance_requests x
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
    requestId: string,
    fields: {
      subjectId?: string;
      requestType?: string;
      requestedOn?: string | null;
      status?: string;
    },
  ): Promise<ClearanceRequestRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, requestId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.subjectId !== undefined) {
      push("subject_id", fields.subjectId);
    }
    if (fields.requestType !== undefined) {
      push("request_type", fields.requestType);
    }
    if (fields.requestedOn !== undefined) {
      params.push(fields.requestedOn);
      sets.push(`requested_on = $${params.length}::date`);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, requestId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ClearanceRequestRow>(
      `UPDATE medp_clearance_requests
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
