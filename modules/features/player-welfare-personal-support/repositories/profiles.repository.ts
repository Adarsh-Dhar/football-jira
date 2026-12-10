import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ProfilesRow {
  id: string;
  club_id: string;
  player_id: string;
  support_summary: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ProfilesListOptions {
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

export function toProfiles(row: ProfilesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    supportSummary: row.support_summary ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Profiles = ReturnType<typeof toProfiles>;

export class ProfilesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    supportSummary?: string;
  }): Promise<ProfilesRow> {
    const result = await this.db.query<ProfilesRow>(
      `INSERT INTO welf_profiles
         (club_id, player_id, support_summary)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.supportSummary,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create profiles record");
    }
    return row;
  }

  async findById(
    clubId: string,
    profilesId: string,
  ): Promise<ProfilesRow | null> {
    const result = await this.db.query<ProfilesRow>(
      `SELECT * FROM welf_profiles
       WHERE club_id = $1 AND id = $2`,
      [clubId, profilesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ProfilesListOptions,
  ): Promise<{ rows: ProfilesRow[]; total: number }> {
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
      this.db.query<ProfilesRow>(
        `SELECT r.* FROM welf_profiles r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_profiles r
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
    profilesId: string,
    fields: {
      playerId?: string;
      supportSummary?: string;
      status?: string;
    },
  ): Promise<ProfilesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, profilesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.supportSummary !== undefined) {
      push("support_summary", fields.supportSummary);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, profilesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ProfilesRow>(
      `UPDATE welf_profiles
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
