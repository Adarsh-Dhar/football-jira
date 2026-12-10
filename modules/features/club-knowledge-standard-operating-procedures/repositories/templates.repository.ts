import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface TemplatesRow {
  id: string;
  club_id: string;
  title: string;
  template_type: string;
  content_ref: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TemplatesListOptions {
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

export function toTemplates(row: TemplatesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    templateType: row.template_type ?? undefined,
    contentRef: row.content_ref ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Templates = ReturnType<typeof toTemplates>;

export class TemplatesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    templateType: string;
    contentRef?: string;
  }): Promise<TemplatesRow> {
    const result = await this.db.query<TemplatesRow>(
      `INSERT INTO sop_templates
         (club_id, title, template_type, content_ref)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.templateType,
        input.contentRef,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create templates record");
    }
    return row;
  }

  async findById(
    clubId: string,
    templatesId: string,
  ): Promise<TemplatesRow | null> {
    const result = await this.db.query<TemplatesRow>(
      `SELECT * FROM sop_templates
       WHERE club_id = $1 AND id = $2`,
      [clubId, templatesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TemplatesListOptions,
  ): Promise<{ rows: TemplatesRow[]; total: number }> {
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
      this.db.query<TemplatesRow>(
        `SELECT r.* FROM sop_templates r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM sop_templates r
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
    templatesId: string,
    fields: {
      title?: string;
      templateType?: string;
      contentRef?: string;
      status?: string;
    },
  ): Promise<TemplatesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, templatesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.templateType !== undefined) {
      push("template_type", fields.templateType);
    }
    if (fields.contentRef !== undefined) {
      push("content_ref", fields.contentRef);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, templatesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<TemplatesRow>(
      `UPDATE sop_templates
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
