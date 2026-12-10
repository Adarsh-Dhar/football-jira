import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ImageRightsConsentsRow {
  id: string;
  club_id: string;
  player_id: string;
  scope: string;
  expires_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ImageRightsConsentsListOptions {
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

export function toImageRightsConsents(row: ImageRightsConsentsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    scope: row.scope ?? undefined,
    expiresOn: row.expires_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ImageRightsConsents = ReturnType<typeof toImageRightsConsents>;

export class ImageRightsConsentsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    scope: string;
    expiresOn?: string;
  }): Promise<ImageRightsConsentsRow> {
    const result = await this.db.query<ImageRightsConsentsRow>(
      `INSERT INTO ppr_image_rights_consents
         (club_id, player_id, scope, expires_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.scope,
        input.expiresOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create image-rights-consents record");
    }
    return row;
  }

  async findById(
    clubId: string,
    image_rights_consentsId: string,
  ): Promise<ImageRightsConsentsRow | null> {
    const result = await this.db.query<ImageRightsConsentsRow>(
      `SELECT * FROM ppr_image_rights_consents
       WHERE club_id = $1 AND id = $2`,
      [clubId, image_rights_consentsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ImageRightsConsentsListOptions,
  ): Promise<{ rows: ImageRightsConsentsRow[]; total: number }> {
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
      this.db.query<ImageRightsConsentsRow>(
        `SELECT r.* FROM ppr_image_rights_consents r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_image_rights_consents r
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
    image_rights_consentsId: string,
    fields: {
      playerId?: string;
      scope?: string;
      expiresOn?: string;
      status?: string;
    },
  ): Promise<ImageRightsConsentsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, image_rights_consentsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.scope !== undefined) {
      push("scope", fields.scope);
    }
    if (fields.expiresOn !== undefined) {
      push("expires_on", fields.expiresOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, image_rights_consentsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ImageRightsConsentsRow>(
      `UPDATE ppr_image_rights_consents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
