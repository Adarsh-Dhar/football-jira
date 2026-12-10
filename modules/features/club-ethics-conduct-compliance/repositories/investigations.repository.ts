import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface InvestigationsRow {
  id: string;
  club_id: string;
  title: string;
  case_ref: string;
  lead_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface InvestigationsListOptions {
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

export function toInvestigations(row: InvestigationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    caseRef: row.case_ref ?? undefined,
    leadId: row.lead_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Investigations = ReturnType<typeof toInvestigations>;

export class InvestigationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    caseRef: string;
    leadId?: string;
  }): Promise<InvestigationsRow> {
    const result = await this.db.query<InvestigationsRow>(
      `INSERT INTO ethics_investigations
         (club_id, title, case_ref, lead_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.caseRef,
        input.leadId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create investigations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    investigationsId: string,
  ): Promise<InvestigationsRow | null> {
    const result = await this.db.query<InvestigationsRow>(
      `SELECT * FROM ethics_investigations
       WHERE club_id = $1 AND id = $2`,
      [clubId, investigationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: InvestigationsListOptions,
  ): Promise<{ rows: InvestigationsRow[]; total: number }> {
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
      this.db.query<InvestigationsRow>(
        `SELECT r.* FROM ethics_investigations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_investigations r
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
    investigationsId: string,
    fields: {
      title?: string;
      caseRef?: string;
      leadId?: string;
      status?: string;
    },
  ): Promise<InvestigationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, investigationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.caseRef !== undefined) {
      push("case_ref", fields.caseRef);
    }
    if (fields.leadId !== undefined) {
      push("lead_id", fields.leadId);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, investigationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<InvestigationsRow>(
      `UPDATE ethics_investigations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
