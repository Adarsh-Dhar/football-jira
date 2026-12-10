import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface LanguageSupportRow {
  id: string;
  club_id: string;
  player_id: string;
  language: string;
  provider: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface LanguageSupportListOptions {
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

export function toLanguageSupport(row: LanguageSupportRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    language: row.language ?? undefined,
    provider: row.provider ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type LanguageSupport = ReturnType<typeof toLanguageSupport>;

export class LanguageSupportRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    language: string;
    provider?: string;
  }): Promise<LanguageSupportRow> {
    const result = await this.db.query<LanguageSupportRow>(
      `INSERT INTO welf_language_support
         (club_id, player_id, language, provider)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.language,
        input.provider,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create language-support record");
    }
    return row;
  }

  async findById(
    clubId: string,
    language_supportId: string,
  ): Promise<LanguageSupportRow | null> {
    const result = await this.db.query<LanguageSupportRow>(
      `SELECT * FROM welf_language_support
       WHERE club_id = $1 AND id = $2`,
      [clubId, language_supportId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: LanguageSupportListOptions,
  ): Promise<{ rows: LanguageSupportRow[]; total: number }> {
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
      this.db.query<LanguageSupportRow>(
        `SELECT r.* FROM welf_language_support r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_language_support r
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
    language_supportId: string,
    fields: {
      playerId?: string;
      language?: string;
      provider?: string;
      status?: string;
    },
  ): Promise<LanguageSupportRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, language_supportId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.language !== undefined) {
      push("language", fields.language);
    }
    if (fields.provider !== undefined) {
      push("provider", fields.provider);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, language_supportId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<LanguageSupportRow>(
      `UPDATE welf_language_support
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
