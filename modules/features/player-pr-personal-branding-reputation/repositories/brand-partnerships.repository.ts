import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BrandPartnershipsRow {
  id: string;
  club_id: string;
  player_id: string;
  partner: string;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BrandPartnershipsListOptions {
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

export function toBrandPartnerships(row: BrandPartnershipsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    partner: row.partner ?? undefined,
    startsOn: row.starts_on ?? undefined,
    endsOn: row.ends_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type BrandPartnerships = ReturnType<typeof toBrandPartnerships>;

export class BrandPartnershipsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    partner: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<BrandPartnershipsRow> {
    const result = await this.db.query<BrandPartnershipsRow>(
      `INSERT INTO ppr_brand_partnerships
         (club_id, player_id, partner, starts_on, ends_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.partner,
        input.startsOn,
        input.endsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create brand-partnerships record");
    }
    return row;
  }

  async findById(
    clubId: string,
    brand_partnershipsId: string,
  ): Promise<BrandPartnershipsRow | null> {
    const result = await this.db.query<BrandPartnershipsRow>(
      `SELECT * FROM ppr_brand_partnerships
       WHERE club_id = $1 AND id = $2`,
      [clubId, brand_partnershipsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BrandPartnershipsListOptions,
  ): Promise<{ rows: BrandPartnershipsRow[]; total: number }> {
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
      this.db.query<BrandPartnershipsRow>(
        `SELECT r.* FROM ppr_brand_partnerships r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_brand_partnerships r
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
    brand_partnershipsId: string,
    fields: {
      playerId?: string;
      partner?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<BrandPartnershipsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, brand_partnershipsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.partner !== undefined) {
      push("partner", fields.partner);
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
      return this.findById(clubId, brand_partnershipsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BrandPartnershipsRow>(
      `UPDATE ppr_brand_partnerships
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
