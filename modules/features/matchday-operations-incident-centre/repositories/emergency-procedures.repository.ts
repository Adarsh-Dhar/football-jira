import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface EmergencyProceduresRow {
  id: string;
  club_id: string;
  title: string;
  procedure_type: string | null;
  document_key: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EmergencyProceduresListOptions {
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

export function toEmergencyProcedures(row: EmergencyProceduresRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    procedureType: row.procedure_type ?? undefined,
    documentKey: row.document_key ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type EmergencyProcedures = ReturnType<typeof toEmergencyProcedures>;

export class EmergencyProceduresRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    procedureType?: string;
    documentKey?: string;
  }): Promise<EmergencyProceduresRow> {
    const result = await this.db.query<EmergencyProceduresRow>(
      `INSERT INTO mday_emergency_procedures
         (club_id, title, procedure_type, document_key)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.procedureType,
        input.documentKey,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create emergency-procedures record");
    }
    return row;
  }

  async findById(
    clubId: string,
    emergency_proceduresId: string,
  ): Promise<EmergencyProceduresRow | null> {
    const result = await this.db.query<EmergencyProceduresRow>(
      `SELECT * FROM mday_emergency_procedures
       WHERE club_id = $1 AND id = $2`,
      [clubId, emergency_proceduresId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EmergencyProceduresListOptions,
  ): Promise<{ rows: EmergencyProceduresRow[]; total: number }> {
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
      this.db.query<EmergencyProceduresRow>(
        `SELECT r.* FROM mday_emergency_procedures r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mday_emergency_procedures r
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
    emergency_proceduresId: string,
    fields: {
      title?: string;
      procedureType?: string;
      documentKey?: string;
      status?: string;
    },
  ): Promise<EmergencyProceduresRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, emergency_proceduresId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.procedureType !== undefined) {
      push("procedure_type", fields.procedureType);
    }
    if (fields.documentKey !== undefined) {
      push("document_key", fields.documentKey);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, emergency_proceduresId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<EmergencyProceduresRow>(
      `UPDATE mday_emergency_procedures
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
