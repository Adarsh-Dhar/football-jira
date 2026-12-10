import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface OrgChangesRow {
  id: string;
  club_id: string;
  change_type: string;
  description: string | null;
  effective_on: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface OrgChangesListOptions {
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

export function toOrgChanges(row: OrgChangesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    changeType: row.change_type ?? undefined,
    description: row.description ?? undefined,
    effectiveOn: row.effective_on ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type OrgChanges = ReturnType<typeof toOrgChanges>;

export class OrgChangesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    changeType: string;
    description?: string;
    effectiveOn?: string;
  }): Promise<OrgChangesRow> {
    const result = await this.db.query<OrgChangesRow>(
      `INSERT INTO gov_org_changes
         (club_id, change_type, description, effective_on)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.changeType,
        input.description,
        input.effectiveOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create org-changes record");
    }
    return row;
  }

  async findById(
    clubId: string,
    org_changesId: string,
  ): Promise<OrgChangesRow | null> {
    const result = await this.db.query<OrgChangesRow>(
      `SELECT * FROM gov_org_changes
       WHERE club_id = $1 AND id = $2`,
      [clubId, org_changesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: OrgChangesListOptions,
  ): Promise<{ rows: OrgChangesRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<OrgChangesRow>(
        `SELECT r.* FROM gov_org_changes r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_org_changes r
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
    org_changesId: string,
    fields: {
      changeType?: string;
      description?: string;
      effectiveOn?: string;
    },
  ): Promise<OrgChangesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, org_changesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.changeType !== undefined) {
      push("change_type", fields.changeType);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.effectiveOn !== undefined) {
      push("effective_on", fields.effectiveOn);
    }

    if (sets.length === 0) {
      return this.findById(clubId, org_changesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<OrgChangesRow>(
      `UPDATE gov_org_changes
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
