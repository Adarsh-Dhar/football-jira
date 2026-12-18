import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DeclarationsRow {
  id: string;
  club_id: string;
  declarant_id: string;
  declaration_type: string;
  description: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  staff_name?: string | null;
}

export interface DeclarationsListOptions {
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

export function toDeclarations(row: DeclarationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    declarantId: row.declarant_id ?? undefined,
    declarationType: row.declaration_type ?? undefined,
    description: row.description ?? undefined,
    staffName: row.staff_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Declarations = ReturnType<typeof toDeclarations>;

export class DeclarationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    declarantId: string;
    declarationType: string;
    description?: string;
  }): Promise<DeclarationsRow> {
    const result = await this.db.query<DeclarationsRow>(
      `INSERT INTO ethics_declarations
         (club_id, declarant_id, declaration_type, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.declarantId,
        input.declarationType,
        input.description,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create declarations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    declarationsId: string,
  ): Promise<DeclarationsRow | null> {
    const result = await this.db.query<DeclarationsRow>(
      `SELECT r.*, s.full_name AS staff_name
       FROM ethics_declarations r
       LEFT JOIN hr_staff s
             ON s.club_id = r.club_id AND s.id = r.declarant_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, declarationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DeclarationsListOptions,
  ): Promise<{ rows: DeclarationsRow[]; total: number }> {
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
      this.db.query<DeclarationsRow>(
        `SELECT r.*, s.full_name AS staff_name
         FROM ethics_declarations r
       LEFT JOIN hr_staff s
                      ON s.club_id = r.club_id AND s.id = r.declarant_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ethics_declarations r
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
    declarationsId: string,
    fields: {
      declarantId?: string;
      declarationType?: string;
      description?: string;
      status?: string;
    },
  ): Promise<DeclarationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, declarationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.declarantId !== undefined) {
      push("declarant_id", fields.declarantId);
    }
    if (fields.declarationType !== undefined) {
      push("declaration_type", fields.declarationType);
    }
    if (fields.description !== undefined) {
      push("description", fields.description);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, declarationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DeclarationsRow>(
      `UPDATE ethics_declarations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
