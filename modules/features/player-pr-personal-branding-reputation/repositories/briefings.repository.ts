import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BriefingsRow {
  id: string;
  club_id: string;
  appearance_id: string;
  content_ref: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BriefingsListOptions {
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

export function toBriefings(row: BriefingsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    appearanceId: row.appearance_id ?? undefined,
    contentRef: row.content_ref ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Briefings = ReturnType<typeof toBriefings>;

export class BriefingsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    appearanceId: string;
    contentRef?: string;
  }): Promise<BriefingsRow> {
    const result = await this.db.query<BriefingsRow>(
      `INSERT INTO ppr_briefings
         (club_id, appearance_id, content_ref)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.appearanceId,
        input.contentRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create briefings record");
    }
    return row;
  }

  async findById(
    clubId: string,
    briefingsId: string,
  ): Promise<BriefingsRow | null> {
    const result = await this.db.query<BriefingsRow>(
      `SELECT * FROM ppr_briefings
       WHERE club_id = $1 AND id = $2`,
      [clubId, briefingsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BriefingsListOptions,
  ): Promise<{ rows: BriefingsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<BriefingsRow>(
        `SELECT r.* FROM ppr_briefings r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_briefings r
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
    briefingsId: string,
    fields: {
      appearanceId?: string;
      contentRef?: string;
    },
  ): Promise<BriefingsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, briefingsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.appearanceId !== undefined) {
      push("appearance_id", fields.appearanceId);
    }
    if (fields.contentRef !== undefined) {
      push("content_ref", fields.contentRef);
    }

    if (sets.length === 0) {
      return this.findById(clubId, briefingsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BriefingsRow>(
      `UPDATE ppr_briefings
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
