import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface BrandProfilesRow {
  id: string;
  club_id: string;
  player_id: string;
  positioning: string | null;
  strategy_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface BrandProfilesListOptions {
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

export function toBrandProfiles(row: BrandProfilesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    positioning: row.positioning ?? undefined,
    strategyRef: row.strategy_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type BrandProfiles = ReturnType<typeof toBrandProfiles>;

export class BrandProfilesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    positioning?: string;
    strategyRef?: string;
  }): Promise<BrandProfilesRow> {
    const result = await this.db.query<BrandProfilesRow>(
      `INSERT INTO ppr_brand_profiles
         (club_id, player_id, positioning, strategy_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.positioning,
        input.strategyRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create brand-profiles record");
    }
    return row;
  }

  async findById(
    clubId: string,
    brand_profilesId: string,
  ): Promise<BrandProfilesRow | null> {
    const result = await this.db.query<BrandProfilesRow>(
      `SELECT * FROM ppr_brand_profiles
       WHERE club_id = $1 AND id = $2`,
      [clubId, brand_profilesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: BrandProfilesListOptions,
  ): Promise<{ rows: BrandProfilesRow[]; total: number }> {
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
      this.db.query<BrandProfilesRow>(
        `SELECT r.* FROM ppr_brand_profiles r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_brand_profiles r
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
    brand_profilesId: string,
    fields: {
      playerId?: string;
      positioning?: string;
      strategyRef?: string;
      status?: string;
    },
  ): Promise<BrandProfilesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, brand_profilesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.positioning !== undefined) {
      push("positioning", fields.positioning);
    }
    if (fields.strategyRef !== undefined) {
      push("strategy_ref", fields.strategyRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, brand_profilesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<BrandProfilesRow>(
      `UPDATE ppr_brand_profiles
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
