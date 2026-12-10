import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InternalRestrictionRow {
  id: string;
  club_id: string;
  player_id: string;
  restriction_type: string;
  reason: string | null;
  starts_on: string | Date | null;
  ends_on: string | Date | null;
  status: string;
  approval_status: string;
  reviewed_by: string | null;
  reviewed_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface InternalRestrictionListOptions {
  playerId?: string;
  status?: string;
  approvalStatus?: string;
  page: number;
  limit: number;
}

function isoDate(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toInternalRestriction(row: InternalRestrictionRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    restrictionType: row.restriction_type,
    reason: row.reason ?? undefined,
    startsOn: isoDate(row.starts_on) ?? undefined,
    endsOn: isoDate(row.ends_on) ?? undefined,
    status: row.status,
    approvalStatus: row.approval_status,
    reviewedBy: row.reviewed_by ?? undefined,
    reviewedAt: iso(row.reviewed_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type InternalRestriction = ReturnType<
  typeof toInternalRestriction
>;

export class InternalRestrictionRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    restrictionType: string;
    reason?: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<InternalRestrictionRow> {
    const result = await this.db.query<InternalRestrictionRow>(
      `INSERT INTO elig_internal_restrictions
         (club_id, player_id, restriction_type, reason,
          starts_on, ends_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.restrictionType,
        input.reason ?? null,
        input.startsOn ?? null,
        input.endsOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create internal restriction");
    }
    return row;
  }

  async findById(
    clubId: string,
    restrictionId: string,
  ): Promise<InternalRestrictionRow | null> {
    const result = await this.db.query<InternalRestrictionRow>(
      `SELECT * FROM elig_internal_restrictions
       WHERE club_id = $1 AND id = $2`,
      [clubId, restrictionId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: InternalRestrictionListOptions,
  ): Promise<{ rows: InternalRestrictionRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) {
      add("r.player_id = ?", options.playerId);
    }
    if (options.status) {
      add("r.status = ?", options.status);
    }
    if (options.approvalStatus) {
      add("r.approval_status = ?", options.approvalStatus);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<InternalRestrictionRow>(
        `SELECT r.* FROM elig_internal_restrictions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM elig_internal_restrictions r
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
    restrictionId: string,
    fields: {
      playerId?: string;
      restrictionType?: string;
      reason?: string | null;
      startsOn?: string | null;
      endsOn?: string | null;
      status?: string;
      approvalStatus?: string;
      reviewedBy?: string | null;
      reviewedAt?: string | null;
    },
  ): Promise<InternalRestrictionRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, restrictionId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.restrictionType !== undefined) {
      push("restriction_type", fields.restrictionType);
    }
    if (fields.reason !== undefined) {
      push("reason", fields.reason);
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
    if (fields.approvalStatus !== undefined) {
      push("approval_status", fields.approvalStatus);
    }
    if (fields.reviewedBy !== undefined) {
      push("reviewed_by", fields.reviewedBy);
    }
    if (fields.reviewedAt !== undefined) {
      push("reviewed_at", fields.reviewedAt);
    }

    if (sets.length === 0) {
      return this.findById(clubId, restrictionId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<InternalRestrictionRow>(
      `UPDATE elig_internal_restrictions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Approved, active restrictions for one player. */
  async listActiveApprovedForPlayer(
    clubId: string,
    playerId: string,
  ): Promise<InternalRestrictionRow[]> {
    const result = await this.db.query<InternalRestrictionRow>(
      `SELECT * FROM elig_internal_restrictions
       WHERE club_id = $1 AND player_id = $2
         AND status = 'active' AND approval_status = 'approved'`,
      [clubId, playerId],
    );
    return result.rows;
  }
}
