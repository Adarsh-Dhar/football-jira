import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AcknowledgementsRow {
  id: string;
  club_id: string;
  document_id: string;
  person_id: string;
  acknowledged_at: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  document_name?: string | null;
  staff_name?: string | null;
}

export interface AcknowledgementsListOptions {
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

export function toAcknowledgements(row: AcknowledgementsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    documentId: row.document_id ?? undefined,
    personId: row.person_id ?? undefined,
    acknowledgedAt: iso(row.acknowledged_at) ?? undefined,
    documentName: row.document_name ?? undefined,
    staffName: row.staff_name ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Acknowledgements = ReturnType<typeof toAcknowledgements>;

export class AcknowledgementsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    documentId: string;
    personId: string;
    acknowledgedAt?: string;
  }): Promise<AcknowledgementsRow> {
    const result = await this.db.query<AcknowledgementsRow>(
      `INSERT INTO sop_acknowledgements
         (club_id, document_id, person_id, acknowledged_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.documentId,
        input.personId,
        input.acknowledgedAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create acknowledgements record");
    }
    return row;
  }

  async findById(
    clubId: string,
    acknowledgementsId: string,
  ): Promise<AcknowledgementsRow | null> {
    const result = await this.db.query<AcknowledgementsRow>(
      `SELECT r.*, doc.title AS document_name, s.full_name AS staff_name
       FROM sop_acknowledgements r
       LEFT JOIN sop_documents doc
             ON doc.club_id = r.club_id AND doc.id = r.document_id
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.person_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, acknowledgementsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AcknowledgementsListOptions,
  ): Promise<{ rows: AcknowledgementsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AcknowledgementsRow>(
        `SELECT r.*, doc.title AS document_name, s.full_name AS staff_name
         FROM sop_acknowledgements r
       LEFT JOIN sop_documents doc
                      ON doc.club_id = r.club_id AND doc.id = r.document_id
                LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.person_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sop_acknowledgements r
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
    acknowledgementsId: string,
    fields: {
      documentId?: string;
      personId?: string;
      acknowledgedAt?: string;
    },
  ): Promise<AcknowledgementsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, acknowledgementsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.documentId !== undefined) {
      push("document_id", fields.documentId);
    }
    if (fields.personId !== undefined) {
      push("person_id", fields.personId);
    }
    if (fields.acknowledgedAt !== undefined) {
      push("acknowledged_at", fields.acknowledgedAt);
    }

    if (sets.length === 0) {
      return this.findById(clubId, acknowledgementsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AcknowledgementsRow>(
      `UPDATE sop_acknowledgements
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
