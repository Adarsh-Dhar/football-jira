import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface MenusRow {
  id: string;
  club_id: string;
  name: string;
  meal_type: string | null;
  items: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface MenusListOptions {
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

export function toMenus(row: MenusRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    name: row.name ?? undefined,
    mealType: row.meal_type ?? undefined,
    items: row.items ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Menus = ReturnType<typeof toMenus>;

export class MenusRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    name: string;
    mealType?: string;
    items?: string;
  }): Promise<MenusRow> {
    const result = await this.db.query<MenusRow>(
      `INSERT INTO nutr_menus
         (club_id, name, meal_type, items)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.name,
        input.mealType,
        input.items,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create menus record");
    }
    return row;
  }

  async findById(
    clubId: string,
    menusId: string,
  ): Promise<MenusRow | null> {
    const result = await this.db.query<MenusRow>(
      `SELECT * FROM nutr_menus
       WHERE club_id = $1 AND id = $2`,
      [clubId, menusId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: MenusListOptions,
  ): Promise<{ rows: MenusRow[]; total: number }> {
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
      this.db.query<MenusRow>(
        `SELECT r.* FROM nutr_menus r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM nutr_menus r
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
    menusId: string,
    fields: {
      name?: string;
      mealType?: string;
      items?: string;
      status?: string;
    },
  ): Promise<MenusRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, menusId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.name !== undefined) {
      push("name", fields.name);
    }
    if (fields.mealType !== undefined) {
      push("meal_type", fields.mealType);
    }
    if (fields.items !== undefined) {
      push("items", fields.items);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, menusId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<MenusRow>(
      `UPDATE nutr_menus
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
