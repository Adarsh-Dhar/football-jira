import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface RisksRow {
  id: string;
  club_id: string;
  title: string;
  owner_id: string | null;
  likelihood: string | null;
  impact: string | null;
  mitigation: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface RisksListOptions {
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

export function toRisks(row: RisksRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    ownerId: row.owner_id ?? undefined,
    likelihood: row.likelihood ?? undefined,
    impact: row.impact ?? undefined,
    mitigation: row.mitigation ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Risks = ReturnType<typeof toRisks>;

export class RisksRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    ownerId?: string;
    likelihood?: string;
    impact?: string;
    mitigation?: string;
  }): Promise<RisksRow> {
    const result = await this.db.query<RisksRow>(
      `INSERT INTO sec_risks
         (club_id, title, owner_id, likelihood, impact, mitigation)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.ownerId,
        input.likelihood,
        input.impact,
        input.mitigation,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create risks record");
    }
    return row;
  }

  async findById(
    clubId: string,
    risksId: string,
  ): Promise<RisksRow | null> {
    const result = await this.db.query<RisksRow>(
      `SELECT * FROM sec_risks
       WHERE club_id = $1 AND id = $2`,
      [clubId, risksId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: RisksListOptions,
  ): Promise<{ rows: RisksRow[]; total: number }> {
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
      this.db.query<RisksRow>(
        `SELECT r.* FROM sec_risks r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sec_risks r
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
    risksId: string,
    fields: {
      title?: string;
      ownerId?: string;
      likelihood?: string;
      impact?: string;
      mitigation?: string;
      status?: string;
    },
  ): Promise<RisksRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, risksId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.ownerId !== undefined) {
      push("owner_id", fields.ownerId);
    }
    if (fields.likelihood !== undefined) {
      push("likelihood", fields.likelihood);
    }
    if (fields.impact !== undefined) {
      push("impact", fields.impact);
    }
    if (fields.mitigation !== undefined) {
      push("mitigation", fields.mitigation);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, risksId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<RisksRow>(
      `UPDATE sec_risks
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
