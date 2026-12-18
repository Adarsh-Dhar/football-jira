import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ScoutingReportsRow {
  id: string;
  club_id: string;
  title: string;
  target_id: string | null;
  author_id: string | null;
  technical: string | null;
  tactical: string | null;
  summary: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  target_name?: string | null;
  player_name?: string | null;
}

export interface ScoutingReportsListOptions {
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

export function toScoutingReports(row: ScoutingReportsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    targetId: row.target_id ?? undefined,
    authorId: row.author_id ?? undefined,
    technical: row.technical ?? undefined,
    tactical: row.tactical ?? undefined,
    summary: row.summary ?? undefined,
    targetName: row.target_name ?? undefined,
    playerName: row.player_name ?? row.target_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ScoutingReports = ReturnType<typeof toScoutingReports>;

export class ScoutingReportsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    targetId?: string;
    authorId?: string;
    technical?: string;
    tactical?: string;
    summary?: string;
  }): Promise<ScoutingReportsRow> {
    const result = await this.db.query<ScoutingReportsRow>(
      `INSERT INTO recruit_scouting_reports
         (club_id, title, target_id, author_id, technical, tactical, summary)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.targetId,
        input.authorId,
        input.technical,
        input.tactical,
        input.summary,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create scouting-reports record");
    }
    return row;
  }

  async findById(
    clubId: string,
    scouting_reportsId: string,
  ): Promise<ScoutingReportsRow | null> {
    const result = await this.db.query<ScoutingReportsRow>(
      `SELECT r.*, t.title AS target_name, p.full_name AS player_name
       FROM recruit_scouting_reports r
       LEFT JOIN recruit_targets t
             ON t.club_id = r.club_id AND t.id = r.target_id
       LEFT JOIN squad_players p
             ON p.club_id = t.club_id AND p.id = t.squad_player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, scouting_reportsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ScoutingReportsListOptions,
  ): Promise<{ rows: ScoutingReportsRow[]; total: number }> {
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
      this.db.query<ScoutingReportsRow>(
        `SELECT r.*, t.title AS target_name, p.full_name AS player_name
         FROM recruit_scouting_reports r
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
        `SELECT COUNT(*)::text AS count FROM recruit_scouting_reports r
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
    scouting_reportsId: string,
    fields: {
      title?: string;
      targetId?: string;
      authorId?: string;
      technical?: string;
      tactical?: string;
      summary?: string;
      status?: string;
    },
  ): Promise<ScoutingReportsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, scouting_reportsId];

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
    if (fields.authorId !== undefined) {
      push("author_id", fields.authorId);
    }
    if (fields.technical !== undefined) {
      push("technical", fields.technical);
    }
    if (fields.tactical !== undefined) {
      push("tactical", fields.tactical);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, scouting_reportsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ScoutingReportsRow>(
      `UPDATE recruit_scouting_reports
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
