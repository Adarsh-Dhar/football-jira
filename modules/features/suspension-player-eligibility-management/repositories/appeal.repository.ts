import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedSuspensionName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface AppealRow {
  id: string;
  club_id: string;
  suspension_id: string;
  deadline_on: string | Date | null;
  filed_on: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  suspension_competition?: string | null;
}

export interface AppealListOptions {
  suspensionId?: string;
  status?: string;
  page: number;
  limit: number;
}

function isoDate(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toAppeal(row: AppealRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    suspensionId: row.suspension_id,
    deadlineOn: isoDate(row.deadline_on) ?? undefined,
    filedOn: isoDate(row.filed_on) ?? undefined,
    status: row.status,
    suspensionName: joinedSuspensionName(row),
    playerName: joinedPlayerName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Appeal = ReturnType<typeof toAppeal>;

export class AppealRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    suspensionId: string;
    deadlineOn?: string;
    filedOn?: string;
    status?: string;
  }): Promise<AppealRow> {
    const result = await this.db.query<AppealRow>(
      `INSERT INTO elig_appeals
         (club_id, suspension_id, deadline_on, filed_on, status)
       VALUES ($1, $2, $3, $4, COALESCE($5, 'open'))
       RETURNING *`,
      [
        input.clubId,
        input.suspensionId,
        input.deadlineOn ?? null,
        input.filedOn ?? null,
        input.status ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create appeal");
    }
    return row;
  }

  async findById(
    clubId: string,
    appealId: string,
  ): Promise<AppealRow | null> {
    const result = await this.db.query<AppealRow>(
      `SELECT a.*, p.full_name AS player_name, su.competition AS suspension_competition FROM elig_appeals a
       LEFT JOIN elig_suspensions su
             ON su.club_id = a.club_id AND su.id = a.suspension_id
           LEFT JOIN squad_players p
             ON p.club_id = su.club_id AND p.id = su.player_id
       WHERE a.club_id = $1 AND a.id = $2`,
      [clubId, appealId],
    );
    return result.rows[0] ?? null;
  }

  /** The open appeal for a suspension, if one exists. */
  async findOpenBySuspension(
    clubId: string,
    suspensionId: string,
  ): Promise<AppealRow | null> {
    const result = await this.db.query<AppealRow>(
      `SELECT * FROM elig_appeals
       WHERE club_id = $1 AND suspension_id = $2
         AND status = 'open'
       LIMIT 1`,
      [clubId, suspensionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AppealListOptions,
  ): Promise<{ rows: AppealRow[]; total: number }> {
    const conditions = ["a.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.suspensionId) {
      add("a.suspension_id = ?", options.suspensionId);
    }
    if (options.status) {
      add("a.status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AppealRow>(
        `SELECT a.*, p.full_name AS player_name, su.competition AS suspension_competition FROM elig_appeals a
         LEFT JOIN elig_suspensions su
             ON su.club_id = a.club_id AND su.id = a.suspension_id
           LEFT JOIN squad_players p
             ON p.club_id = su.club_id AND p.id = su.player_id
         WHERE ${where}
         ORDER BY a.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_appeals a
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
    appealId: string,
    fields: {
      suspensionId?: string;
      deadlineOn?: string | null;
      filedOn?: string | null;
      status?: string;
    },
  ): Promise<AppealRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, appealId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.suspensionId !== undefined) {
      push("suspension_id", fields.suspensionId);
    }
    if (fields.deadlineOn !== undefined) {
      push("deadline_on", fields.deadlineOn);
    }
    if (fields.filedOn !== undefined) {
      push("filed_on", fields.filedOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, appealId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AppealRow>(
      `UPDATE elig_appeals
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Open appeals whose deadline falls inside the next N days. */
  async listOpenWithDeadlineBefore(
    clubId: string,
    beforeDate: string,
  ): Promise<AppealRow[]> {
    const result = await this.db.query<AppealRow>(
      `SELECT * FROM elig_appeals
       WHERE club_id = $1 AND status = 'open'
         AND deadline_on <= $2`,
      [clubId, beforeDate],
    );
    return result.rows;
  }

  /** Open appeals whose deadline has already passed. */
  async listOpenPastDeadline(
    clubId: string,
    today: string,
  ): Promise<AppealRow[]> {
    const result = await this.db.query<AppealRow>(
      `SELECT * FROM elig_appeals
       WHERE club_id = $1 AND status = 'open'
         AND deadline_on < $2`,
      [clubId, today],
    );
    return result.rows;
  }
}
