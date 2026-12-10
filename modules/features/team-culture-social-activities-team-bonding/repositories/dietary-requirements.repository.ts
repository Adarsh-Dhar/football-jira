import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DietaryRequirementsRow {
  id: string;
  club_id: string;
  person_id: string;
  event_id: string | null;
  requirement: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DietaryRequirementsListOptions {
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

export function toDietaryRequirements(row: DietaryRequirementsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    personId: row.person_id ?? undefined,
    eventId: row.event_id ?? undefined,
    requirement: row.requirement ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DietaryRequirements = ReturnType<typeof toDietaryRequirements>;

export class DietaryRequirementsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    personId: string;
    eventId?: string;
    requirement: string;
  }): Promise<DietaryRequirementsRow> {
    const result = await this.db.query<DietaryRequirementsRow>(
      `INSERT INTO culture_dietary_requirements
         (club_id, person_id, event_id, requirement)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.personId,
        input.eventId,
        input.requirement,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create dietary-requirements record");
    }
    return row;
  }

  async findById(
    clubId: string,
    dietary_requirementsId: string,
  ): Promise<DietaryRequirementsRow | null> {
    const result = await this.db.query<DietaryRequirementsRow>(
      `SELECT * FROM culture_dietary_requirements
       WHERE club_id = $1 AND id = $2`,
      [clubId, dietary_requirementsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DietaryRequirementsListOptions,
  ): Promise<{ rows: DietaryRequirementsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DietaryRequirementsRow>(
        `SELECT r.* FROM culture_dietary_requirements r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM culture_dietary_requirements r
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
    dietary_requirementsId: string,
    fields: {
      personId?: string;
      eventId?: string;
      requirement?: string;
    },
  ): Promise<DietaryRequirementsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, dietary_requirementsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.eventId !== undefined) {
      push("event_id", fields.eventId);
    }
    if (fields.requirement !== undefined) {
      push("requirement", fields.requirement);
    }

    if (sets.length === 0) {
      return this.findById(clubId, dietary_requirementsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DietaryRequirementsRow>(
      `UPDATE culture_dietary_requirements
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
