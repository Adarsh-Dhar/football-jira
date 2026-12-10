import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AssetLibraryRow {
  id: string;
  club_id: string;
  player_id: string | null;
  asset_type: string;
  file_ref: string | null;
  consent_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AssetLibraryListOptions {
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

export function toAssetLibrary(row: AssetLibraryRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    assetType: row.asset_type ?? undefined,
    fileRef: row.file_ref ?? undefined,
    consentRef: row.consent_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AssetLibrary = ReturnType<typeof toAssetLibrary>;

export class AssetLibraryRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId?: string;
    assetType: string;
    fileRef?: string;
    consentRef?: string;
  }): Promise<AssetLibraryRow> {
    const result = await this.db.query<AssetLibraryRow>(
      `INSERT INTO ppr_asset_library
         (club_id, player_id, asset_type, file_ref, consent_ref)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.assetType,
        input.fileRef,
        input.consentRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create asset-library record");
    }
    return row;
  }

  async findById(
    clubId: string,
    asset_libraryId: string,
  ): Promise<AssetLibraryRow | null> {
    const result = await this.db.query<AssetLibraryRow>(
      `SELECT * FROM ppr_asset_library
       WHERE club_id = $1 AND id = $2`,
      [clubId, asset_libraryId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AssetLibraryListOptions,
  ): Promise<{ rows: AssetLibraryRow[]; total: number }> {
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
      this.db.query<AssetLibraryRow>(
        `SELECT r.* FROM ppr_asset_library r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ppr_asset_library r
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
    asset_libraryId: string,
    fields: {
      playerId?: string;
      assetType?: string;
      fileRef?: string;
      consentRef?: string;
      status?: string;
    },
  ): Promise<AssetLibraryRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, asset_libraryId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.assetType !== undefined) {
      push("asset_type", fields.assetType);
    }
    if (fields.fileRef !== undefined) {
      push("file_ref", fields.fileRef);
    }
    if (fields.consentRef !== undefined) {
      push("consent_ref", fields.consentRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, asset_libraryId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AssetLibraryRow>(
      `UPDATE ppr_asset_library
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
