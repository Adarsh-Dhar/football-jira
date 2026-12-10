import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ReadinessChecklistsRow {
  id: string;
  club_id: string;
  fixture_id: string | null;
  title: string;
  items: unknown;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ReadinessChecklistsListOptions {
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

export function toReadinessChecklists(row: ReadinessChecklistsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    fixtureId: row.fixture_id ?? undefined,
    title: row.title ?? undefined,
    items: row.items ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ReadinessChecklists = ReturnType<typeof toReadinessChecklists>;

export class ReadinessChecklistsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    fixtureId?: string;
    title: string;
    items?: string;
  }): Promise<ReadinessChecklistsRow> {
    const result = await this.db.query<ReadinessChecklistsRow>(
      `INSERT INTO kit_readiness_checklists
         (club_id, fixture_id, title, items)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.fixtureId,
        input.title,
        input.items,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create readiness-checklists record");
    }
    return row;
  }

  async findById(
    clubId: string,
    readiness_checklistsId: string,
  ): Promise<ReadinessChecklistsRow | null> {
    const result = await this.db.query<ReadinessChecklistsRow>(
      `SELECT * FROM kit_readiness_checklists
       WHERE club_id = $1 AND id = $2`,
      [clubId, readiness_checklistsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ReadinessChecklistsListOptions,
  ): Promise<{ rows: ReadinessChecklistsRow[]; total: number }> {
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
      this.db.query<ReadinessChecklistsRow>(
        `SELECT r.* FROM kit_readiness_checklists r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM kit_readiness_checklists r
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
    readiness_checklistsId: string,
    fields: {
      fixtureId?: string;
      title?: string;
      items?: string;
      status?: string;
    },
  ): Promise<ReadinessChecklistsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, readiness_checklistsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.fixtureId !== undefined) {
      push("fixture_id", fields.fixtureId);
    }
    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.items !== undefined) {
      push("items", fields.items);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, readiness_checklistsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ReadinessChecklistsRow>(
      `UPDATE kit_readiness_checklists
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
