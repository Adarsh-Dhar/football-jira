import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface VisaApplicationsRow {
  id: string;
  club_id: string;
  person_id: string;
  visa_type: string;
  submitted_on: string | null;
  decision_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface VisaApplicationsListOptions {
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

export function toVisaApplications(row: VisaApplicationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    personId: row.person_id ?? undefined,
    visaType: row.visa_type ?? undefined,
    submittedOn: row.submitted_on ?? undefined,
    decisionOn: row.decision_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type VisaApplications = ReturnType<typeof toVisaApplications>;

export class VisaApplicationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    personId: string;
    visaType: string;
    submittedOn?: string;
    decisionOn?: string;
  }): Promise<VisaApplicationsRow> {
    const result = await this.db.query<VisaApplicationsRow>(
      `INSERT INTO accom_visa_applications
         (club_id, person_id, visa_type, submitted_on, decision_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.personId,
        input.visaType,
        input.submittedOn,
        input.decisionOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create visa-applications record");
    }
    return row;
  }

  async findById(
    clubId: string,
    visa_applicationsId: string,
  ): Promise<VisaApplicationsRow | null> {
    const result = await this.db.query<VisaApplicationsRow>(
      `SELECT * FROM accom_visa_applications
       WHERE club_id = $1 AND id = $2`,
      [clubId, visa_applicationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: VisaApplicationsListOptions,
  ): Promise<{ rows: VisaApplicationsRow[]; total: number }> {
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
      this.db.query<VisaApplicationsRow>(
        `SELECT r.* FROM accom_visa_applications r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM accom_visa_applications r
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
    visa_applicationsId: string,
    fields: {
      personId?: string;
      visaType?: string;
      submittedOn?: string;
      decisionOn?: string;
      status?: string;
    },
  ): Promise<VisaApplicationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, visa_applicationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.visaType !== undefined) {
      push("visa_type", fields.visaType);
    }
    if (fields.submittedOn !== undefined) {
      push("submitted_on", fields.submittedOn);
    }
    if (fields.decisionOn !== undefined) {
      push("decision_on", fields.decisionOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, visa_applicationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<VisaApplicationsRow>(
      `UPDATE accom_visa_applications
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
