import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DueDiligenceRow {
  id: string;
  club_id: string;
  title: string;
  target_id: string | null;
  findings: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  target_name?: string | null;
  player_name?: string | null;
}

export interface DueDiligenceListOptions {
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

export function toDueDiligence(row: DueDiligenceRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    targetId: row.target_id ?? undefined,
    findings: row.findings ?? undefined,
    targetName: row.target_name ?? undefined,
    playerName: row.player_name ?? row.target_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DueDiligence = ReturnType<typeof toDueDiligence>;

export class DueDiligenceRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    targetId?: string;
    findings?: string;
  }): Promise<DueDiligenceRow> {
    const result = await this.db.query<DueDiligenceRow>(
      `INSERT INTO recruit_due_diligence
         (club_id, title, target_id, findings)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.targetId,
        input.findings,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create due-diligence record");
    }
    return row;
  }

  async findById(
    clubId: string,
    due_diligenceId: string,
  ): Promise<DueDiligenceRow | null> {
    const result = await this.db.query<DueDiligenceRow>(
      `SELECT r.*, t.title AS target_name, p.full_name AS player_name
       FROM recruit_due_diligence r
       LEFT JOIN recruit_targets t
             ON t.club_id = r.club_id AND t.id = r.target_id
       LEFT JOIN squad_players p
             ON p.club_id = t.club_id AND p.id = t.squad_player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, due_diligenceId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DueDiligenceListOptions,
  ): Promise<{ rows: DueDiligenceRow[]; total: number }> {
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
      this.db.query<DueDiligenceRow>(
        `SELECT r.*, t.title AS target_name, p.full_name AS player_name
         FROM recruit_due_diligence r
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
        `SELECT COUNT(*)::text AS count FROM recruit_due_diligence r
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
    due_diligenceId: string,
    fields: {
      title?: string;
      targetId?: string;
      findings?: string;
      status?: string;
    },
  ): Promise<DueDiligenceRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, due_diligenceId];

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
    if (fields.findings !== undefined) {
      push("findings", fields.findings);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, due_diligenceId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DueDiligenceRow>(
      `UPDATE recruit_due_diligence
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
