import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SystemLinkRow {
  id: string;
  club_id: string;
  external_system: string;
  external_ref: string;
  player_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SystemLinkListOptions {
  status?: string;
  externalSystem?: string;
  playerId?: string;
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

export function toSystemLink(row: SystemLinkRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    externalSystem: row.external_system,
    externalRef: row.external_ref,
    playerId: row.player_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SystemLink = ReturnType<typeof toSystemLink>;

export class SystemLinkRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    externalSystem: string;
    externalRef: string;
    playerId?: string;
  }): Promise<SystemLinkRow> {
    const result = await this.db.query<SystemLinkRow>(
      `INSERT INTO medp_system_links
         (club_id, external_system, external_ref, player_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.externalSystem,
        input.externalRef,
        input.playerId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create system link");
    }
    return row;
  }

  async findById(
    clubId: string,
    linkId: string,
  ): Promise<SystemLinkRow | null> {
    const result = await this.db.query<SystemLinkRow>(
      `SELECT * FROM medp_system_links
       WHERE club_id = $1 AND id = $2`,
      [clubId, linkId],
    );
    return result.rows[0] ?? null;
  }

  /** Active link for an external system + reference, if any. */
  async findActiveByExternalRef(
    clubId: string,
    externalSystem: string,
    externalRef: string,
  ): Promise<SystemLinkRow | null> {
    const result = await this.db.query<SystemLinkRow>(
      `SELECT * FROM medp_system_links
       WHERE club_id = $1
         AND external_system = $2
         AND external_ref = $3
         AND status = 'active'
       LIMIT 1`,
      [clubId, externalSystem, externalRef],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SystemLinkListOptions,
  ): Promise<{ rows: SystemLinkRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.externalSystem) {
      add("external_system = ?", options.externalSystem);
    }
    if (options.playerId) {
      add("player_id = ?", options.playerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SystemLinkRow>(
        `SELECT * FROM medp_system_links
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM medp_system_links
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
    linkId: string,
    fields: {
      externalSystem?: string;
      externalRef?: string;
      playerId?: string | null;
      status?: string;
    },
  ): Promise<SystemLinkRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, linkId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.externalSystem !== undefined) {
      push("external_system", fields.externalSystem);
    }
    if (fields.externalRef !== undefined) {
      push("external_ref", fields.externalRef);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, linkId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SystemLinkRow>(
      `UPDATE medp_system_links
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
