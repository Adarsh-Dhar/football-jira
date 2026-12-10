import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ContentItemsRow {
  id: string;
  club_id: string;
  title: string;
  content_type: string | null;
  fixture_id: string | null;
  body: string | null;
  publish_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ContentItemsListOptions {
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

export function toContentItems(row: ContentItemsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    contentType: row.content_type ?? undefined,
    fixtureId: row.fixture_id ?? undefined,
    body: row.body ?? undefined,
    publishAt: iso(row.publish_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ContentItems = ReturnType<typeof toContentItems>;

export class ContentItemsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    contentType?: string;
    fixtureId?: string;
    body?: string;
    publishAt?: string;
  }): Promise<ContentItemsRow> {
    const result = await this.db.query<ContentItemsRow>(
      `INSERT INTO mktg_content_items
         (club_id, title, content_type, fixture_id, body, publish_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.contentType,
        input.fixtureId,
        input.body,
        input.publishAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create content-items record");
    }
    return row;
  }

  async findById(
    clubId: string,
    content_itemsId: string,
  ): Promise<ContentItemsRow | null> {
    const result = await this.db.query<ContentItemsRow>(
      `SELECT * FROM mktg_content_items
       WHERE club_id = $1 AND id = $2`,
      [clubId, content_itemsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ContentItemsListOptions,
  ): Promise<{ rows: ContentItemsRow[]; total: number }> {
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
      this.db.query<ContentItemsRow>(
        `SELECT r.* FROM mktg_content_items r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM mktg_content_items r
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
    content_itemsId: string,
    fields: {
      title?: string;
      contentType?: string;
      fixtureId?: string;
      body?: string;
      publishAt?: string;
      status?: string;
    },
  ): Promise<ContentItemsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, content_itemsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.contentType !== undefined) {
      push("content_type", fields.contentType);
    }
    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.body !== undefined) {
      push("body", fields.body);
    }
    if (fields.publishAt !== undefined) {
      push("publish_at", fields.publishAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, content_itemsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ContentItemsRow>(
      `UPDATE mktg_content_items
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
