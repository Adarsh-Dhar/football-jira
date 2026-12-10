import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface CampaignsRow {
  id: string;
  club_id: string;
  title: string;
  sponsor_id: string | null;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CampaignsListOptions {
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

export function toCampaigns(row: CampaignsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    sponsorId: row.sponsor_id ?? undefined,
    startsOn: row.starts_on ?? undefined,
    endsOn: row.ends_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Campaigns = ReturnType<typeof toCampaigns>;

export class CampaignsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    sponsorId?: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<CampaignsRow> {
    const result = await this.db.query<CampaignsRow>(
      `INSERT INTO mktg_campaigns
         (club_id, title, sponsor_id, starts_on, ends_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.sponsorId,
        input.startsOn,
        input.endsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create campaigns record");
    }
    return row;
  }

  async findById(
    clubId: string,
    campaignsId: string,
  ): Promise<CampaignsRow | null> {
    const result = await this.db.query<CampaignsRow>(
      `SELECT * FROM mktg_campaigns
       WHERE club_id = $1 AND id = $2`,
      [clubId, campaignsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: CampaignsListOptions,
  ): Promise<{ rows: CampaignsRow[]; total: number }> {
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
      this.db.query<CampaignsRow>(
        `SELECT r.* FROM mktg_campaigns r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mktg_campaigns r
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
    campaignsId: string,
    fields: {
      title?: string;
      sponsorId?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<CampaignsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, campaignsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.sponsorId !== undefined) {
      push("sponsor_id", fields.sponsorId);
    }
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.endsOn !== undefined) {
      push("ends_on", fields.endsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, campaignsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<CampaignsRow>(
      `UPDATE mktg_campaigns
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
