import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BriefingRow {
  id: string;
  club_id: string;
  title: string;
  briefing_date: string | Date;
  summary: string | null;
  audience_role: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function day(value: string | Date): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

export function toBriefing(row: BriefingRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    briefingDate: day(row.briefing_date),
    summary: row.summary ?? undefined,
    audienceRole: row.audience_role ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Briefing = ReturnType<typeof toBriefing>;

export interface BriefingListOptions {
  status?: string;
  page: number;
  pageSize: number;
}

export class BriefingRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    briefingDate: string;
    summary?: string;
    audienceRole?: string;
  }): Promise<BriefingRow> {
    const result = await this.db.query<BriefingRow>(
      `INSERT INTO cmd_briefings
         (club_id, title, briefing_date, summary, audience_role)
       VALUES ($1, $2, $3::date, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.briefingDate,
        input.summary ?? null,
        input.audienceRole ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create briefing");
    }
    return row;
  }

  async findById(
    clubId: string,
    briefingId: string,
  ): Promise<BriefingRow | null> {
    const result = await this.db.query<BriefingRow>(
      `SELECT * FROM cmd_briefings
       WHERE club_id = $1 AND id = $2`,
      [clubId, briefingId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BriefingListOptions,
  ): Promise<{ rows: BriefingRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.pageSize;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<BriefingRow>(
        `SELECT * FROM cmd_briefings
         WHERE ${where}
         ORDER BY briefing_date DESC, created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.pageSize, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cmd_briefings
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
    briefingId: string,
    fields: {
      title?: string;
      briefingDate?: string;
      summary?: string | null;
      audienceRole?: string | null;
      status?: string;
    },
  ): Promise<BriefingRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, briefingId];

    const columns: Record<string, string> = {
      title: "title",
      briefingDate: "briefing_date",
      summary: "summary",
      audienceRole: "audience_role",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(
          column === "briefing_date"
            ? `${column} = $${params.length}::date`
            : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, briefingId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<BriefingRow>(
      `UPDATE cmd_briefings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
