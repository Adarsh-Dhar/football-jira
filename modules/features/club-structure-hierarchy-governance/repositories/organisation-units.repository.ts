import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface OrganisationUnitsRow {
  id: string;
  club_id: string;
  name: string;
  unit_type: string;
  parent_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  parent_name?: string | null;
}

export interface OrganisationUnitsListOptions {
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

export function toOrganisationUnits(row: OrganisationUnitsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    unitType: row.unit_type ?? undefined,
    parentId: row.parent_id ?? undefined,
    parentName: row.parent_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type OrganisationUnits = ReturnType<typeof toOrganisationUnits>;

export class OrganisationUnitsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    unitType: string;
    parentId?: string;
  }): Promise<OrganisationUnitsRow> {
    const result = await this.db.query<OrganisationUnitsRow>(
      `INSERT INTO gov_organisation_units
         (club_id, name, unit_type, parent_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.unitType,
        input.parentId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create organisation-units record");
    }
    return row;
  }

  async findById(
    clubId: string,
    organisation_unitsId: string,
  ): Promise<OrganisationUnitsRow | null> {
    const result = await this.db.query<OrganisationUnitsRow>(
      `SELECT r.*, p.name AS parent_name
       FROM gov_organisation_units r
       LEFT JOIN gov_organisation_units p
             ON p.club_id = r.club_id AND p.id = r.parent_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, organisation_unitsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: OrganisationUnitsListOptions,
  ): Promise<{ rows: OrganisationUnitsRow[]; total: number }> {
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
      this.db.query<OrganisationUnitsRow>(
        `SELECT r.*, p.name AS parent_name
         FROM gov_organisation_units r
       LEFT JOIN gov_organisation_units p
                      ON p.club_id = r.club_id AND p.id = r.parent_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_organisation_units r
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
    organisation_unitsId: string,
    fields: {
      name?: string;
      unitType?: string;
      parentId?: string;
      status?: string;
    },
  ): Promise<OrganisationUnitsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, organisation_unitsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.unitType !== undefined) {
      push("unit_type", fields.unitType);
    }
    if (fields.parentId !== undefined) {
      push("parent_id", fields.parentId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, organisation_unitsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<OrganisationUnitsRow>(
      `UPDATE gov_organisation_units
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
