import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ScoutAccountRow {
  id: string;
  club_id: string;
  staff_id: string;
  user_id: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface ScoutAccountListOptions {
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date ? value.toISOString() : String(value);
}

export function toScoutAccount(row: ScoutAccountRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    staffId: row.staff_id,
    userId: row.user_id,
    staffName: row.staff_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ScoutAccount = ReturnType<typeof toScoutAccount>;

export class ScoutAccountsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    staffId: string;
    userId: string;
  }): Promise<ScoutAccountRow> {
    const result = await this.db.query<ScoutAccountRow>(
      `INSERT INTO recruit_scout_accounts
         (club_id, staff_id, user_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [input.clubId, input.staffId, input.userId],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create scout account link");
    }
    return row;
  }

  async findByUser(
    clubId: string,
    userId: string,
  ): Promise<ScoutAccountRow | null> {
    const result = await this.db.query<ScoutAccountRow>(
      `SELECT a.*, s.full_name AS staff_name
       FROM recruit_scout_accounts a
       LEFT JOIN hr_staff s
             ON s.club_id = a.club_id AND s.id = a.staff_id
       WHERE a.club_id = $1 AND a.user_id = $2`,
      [clubId, userId],
    );
    return result.rows[0] ?? null;
  }

  async findByStaff(
    clubId: string,
    staffId: string,
  ): Promise<ScoutAccountRow | null> {
    const result = await this.db.query<ScoutAccountRow>(
      `SELECT * FROM recruit_scout_accounts
       WHERE club_id = $1 AND staff_id = $2`,
      [clubId, staffId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ScoutAccountListOptions,
  ): Promise<{ rows: ScoutAccountRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ScoutAccountRow>(
        `SELECT a.*, s.full_name AS staff_name
         FROM recruit_scout_accounts a
         LEFT JOIN hr_staff s
               ON s.club_id = a.club_id AND s.id = a.staff_id
         WHERE a.club_id = $1
         ORDER BY a.created_at DESC
         LIMIT $2 OFFSET $3`,
        [clubId, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM recruit_scout_accounts a
         WHERE a.club_id = $1`,
        [clubId],
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }
}
