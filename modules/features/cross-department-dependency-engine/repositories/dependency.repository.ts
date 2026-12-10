import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DepDependencyRow {
  id: string;
  club_id: string;
  title: string;
  from_task_id: string | null;
  to_task_id: string | null;
  department_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DependencyListOptions {
  status?: string;
  departmentId?: string;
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

export function toDependency(row: DepDependencyRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    fromTaskId: row.from_task_id ?? undefined,
    toTaskId: row.to_task_id ?? undefined,
    departmentId: row.department_id ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DepDependency = ReturnType<typeof toDependency>;

export class DependencyRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    fromTaskId?: string;
    toTaskId?: string;
    departmentId?: string;
  }): Promise<DepDependencyRow> {
    const result = await this.db.query<DepDependencyRow>(
      `INSERT INTO dep_dependencies
         (club_id, title, from_task_id, to_task_id, department_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.fromTaskId ?? null,
        input.toTaskId ?? null,
        input.departmentId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create dependency");
    }
    return row;
  }

  async findById(
    clubId: string,
    dependencyId: string,
  ): Promise<DepDependencyRow | null> {
    const result = await this.db.query<DepDependencyRow>(
      `SELECT * FROM dep_dependencies
       WHERE club_id = $1 AND id = $2`,
      [clubId, dependencyId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DependencyListOptions,
  ): Promise<{ rows: DepDependencyRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    if (options.departmentId) {
      params.push(options.departmentId);
      conditions.push(`department_id = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DepDependencyRow>(
        `SELECT * FROM dep_dependencies
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dep_dependencies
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
    dependencyId: string,
    fields: {
      title?: string;
      fromTaskId?: string;
      toTaskId?: string;
      departmentId?: string;
      status?: string;
    },
  ): Promise<DepDependencyRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, dependencyId];

    const columns: Record<string, string> = {
      title: "title",
      fromTaskId: "from_task_id",
      toTaskId: "to_task_id",
      departmentId: "department_id",
      status: "status",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (sets.length === 0) {
      return this.findById(clubId, dependencyId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DepDependencyRow>(
      `UPDATE dep_dependencies
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Dependencies in a given status created before a cutoff. */
  async listByStatusOlderThan(
    clubId: string,
    status: string,
    olderThanIso: string,
    limit: number,
  ): Promise<DepDependencyRow[]> {
    const result = await this.db.query<DepDependencyRow>(
      `SELECT * FROM dep_dependencies
       WHERE club_id = $1 AND status = $2
         AND created_at < $3
       ORDER BY created_at
       LIMIT $4`,
      [clubId, status, olderThanIso, limit],
    );
    return result.rows;
  }
}
