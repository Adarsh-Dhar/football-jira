import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface DisciplinaryNoticesRow {
  id: string;
  club_id: string;
  player_id: string;
  notice_ref: string;
  issued_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
}

export interface DisciplinaryNoticesListOptions {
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

export function toDisciplinaryNotices(row: DisciplinaryNoticesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    noticeRef: row.notice_ref ?? undefined,
    issuedOn: row.issued_on ?? undefined,
    status: row.status,
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DisciplinaryNotices = ReturnType<typeof toDisciplinaryNotices>;

export class DisciplinaryNoticesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    noticeRef: string;
    issuedOn?: string;
  }): Promise<DisciplinaryNoticesRow> {
    const result = await this.db.query<DisciplinaryNoticesRow>(
      `INSERT INTO comp_disciplinary_notices
         (club_id, player_id, notice_ref, issued_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.noticeRef,
        input.issuedOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create disciplinary-notices record");
    }
    return row;
  }

  async findById(
    clubId: string,
    disciplinary_noticesId: string,
  ): Promise<DisciplinaryNoticesRow | null> {
    const result = await this.db.query<DisciplinaryNoticesRow>(
      `SELECT r.*, p.full_name AS player_name FROM comp_disciplinary_notices r
       LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, disciplinary_noticesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DisciplinaryNoticesListOptions,
  ): Promise<{ rows: DisciplinaryNoticesRow[]; total: number }> {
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
      this.db.query<DisciplinaryNoticesRow>(
        `SELECT r.*, p.full_name AS player_name FROM comp_disciplinary_notices r
         LEFT JOIN squad_players p
             ON p.club_id = r.club_id AND p.id = r.player_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM comp_disciplinary_notices r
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
    disciplinary_noticesId: string,
    fields: {
      playerId?: string;
      noticeRef?: string;
      issuedOn?: string;
      status?: string;
    },
  ): Promise<DisciplinaryNoticesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, disciplinary_noticesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.noticeRef !== undefined) {
      push("notice_ref", fields.noticeRef);
    }
    if (fields.issuedOn !== undefined) {
      push("issued_on", fields.issuedOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, disciplinary_noticesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DisciplinaryNoticesRow>(
      `UPDATE comp_disciplinary_notices
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
