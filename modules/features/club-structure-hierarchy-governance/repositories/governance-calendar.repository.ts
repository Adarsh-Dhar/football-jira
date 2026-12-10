import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface GovernanceCalendarRow {
  id: string;
  club_id: string;
  title: string;
  due_on: string;
  owner_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface GovernanceCalendarListOptions {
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

export function toGovernanceCalendar(row: GovernanceCalendarRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    dueOn: row.due_on ?? undefined,
    ownerId: row.owner_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type GovernanceCalendar = ReturnType<typeof toGovernanceCalendar>;

export class GovernanceCalendarRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    dueOn: string;
    ownerId?: string;
  }): Promise<GovernanceCalendarRow> {
    const result = await this.db.query<GovernanceCalendarRow>(
      `INSERT INTO gov_governance_calendar
         (club_id, title, due_on, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.dueOn,
        input.ownerId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create governance-calendar record");
    }
    return row;
  }

  async findById(
    clubId: string,
    governance_calendarId: string,
  ): Promise<GovernanceCalendarRow | null> {
    const result = await this.db.query<GovernanceCalendarRow>(
      `SELECT * FROM gov_governance_calendar
       WHERE club_id = $1 AND id = $2`,
      [clubId, governance_calendarId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: GovernanceCalendarListOptions,
  ): Promise<{ rows: GovernanceCalendarRow[]; total: number }> {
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
      this.db.query<GovernanceCalendarRow>(
        `SELECT r.* FROM gov_governance_calendar r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_governance_calendar r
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
    governance_calendarId: string,
    fields: {
      title?: string;
      dueOn?: string;
      ownerId?: string;
      status?: string;
    },
  ): Promise<GovernanceCalendarRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, governance_calendarId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.dueOn !== undefined) {
      push("due_on", fields.dueOn);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, governance_calendarId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<GovernanceCalendarRow>(
      `UPDATE gov_governance_calendar
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
