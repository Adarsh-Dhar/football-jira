import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface WidgetRow {
  id: string;
  club_id: string;
  title: string;
  widget_type: string;
  config: Record<string, unknown> | null;
  owner_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function config(
  value: Record<string, unknown> | string | null,
): Record<string, unknown> | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch {
      return undefined;
    }
  }
  return value;
}

export function toWidget(row: WidgetRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    widgetType: row.widget_type,
    config: config(row.config),
    ownerId: row.owner_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Widget = ReturnType<typeof toWidget>;

export interface WidgetListOptions {
  status?: string;
  widgetType?: string;
  ownerId?: string;
  page: number;
  pageSize: number;
}

export class WidgetRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    widgetType: string;
    config?: Record<string, unknown>;
    ownerId?: string;
  }): Promise<WidgetRow> {
    const result = await this.db.query<WidgetRow>(
      `INSERT INTO cmd_widgets
         (club_id, title, widget_type, config, owner_id)
       VALUES ($1, $2, $3, $4::jsonb, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.widgetType,
        input.config ? JSON.stringify(input.config) : null,
        input.ownerId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create widget");
    }
    return row;
  }

  async findById(
    clubId: string,
    widgetId: string,
  ): Promise<WidgetRow | null> {
    const result = await this.db.query<WidgetRow>(
      `SELECT * FROM cmd_widgets
       WHERE club_id = $1 AND id = $2`,
      [clubId, widgetId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: WidgetListOptions,
  ): Promise<{ rows: WidgetRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("status = ?", options.status);
    }
    if (options.widgetType) {
      add("widget_type = ?", options.widgetType);
    }
    if (options.ownerId) {
      add("owner_id = ?", options.ownerId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.pageSize;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<WidgetRow>(
        `SELECT * FROM cmd_widgets
         WHERE ${where}
         ORDER BY title
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.pageSize, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM cmd_widgets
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
    widgetId: string,
    fields: {
      title?: string;
      widgetType?: string;
      config?: Record<string, unknown> | null;
      ownerId?: string | null;
      status?: string;
    },
  ): Promise<WidgetRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, widgetId];

    const columns: Record<string, string> = {
      title: "title",
      widgetType: "widget_type",
      config: "config",
      ownerId: "owner_id",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(
          column === "config" && value !== null
            ? JSON.stringify(value)
            : value,
        );
        sets.push(
          column === "config"
            ? `${column} = $${params.length}::jsonb`
            : `${column} = $${params.length}`,
        );
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, widgetId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<WidgetRow>(
      `UPDATE cmd_widgets
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
