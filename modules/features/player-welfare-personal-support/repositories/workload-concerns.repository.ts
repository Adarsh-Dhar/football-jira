import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface WorkloadConcernsRow {
  id: string;
  club_id: string;
  player_id: string;
  summary: string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface WorkloadConcernsListOptions {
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

export function toWorkloadConcerns(row: WorkloadConcernsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    summary: row.summary ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type WorkloadConcerns = ReturnType<typeof toWorkloadConcerns>;

export class WorkloadConcernsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    summary: string;
  }): Promise<WorkloadConcernsRow> {
    const result = await this.db.query<WorkloadConcernsRow>(
      `INSERT INTO welf_workload_concerns
         (club_id, player_id, summary)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.summary,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create workload-concerns record");
    }
    return row;
  }

  async findById(
    clubId: string,
    workload_concernsId: string,
  ): Promise<WorkloadConcernsRow | null> {
    const result = await this.db.query<WorkloadConcernsRow>(
      `SELECT * FROM welf_workload_concerns
       WHERE club_id = $1 AND id = $2`,
      [clubId, workload_concernsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: WorkloadConcernsListOptions,
  ): Promise<{ rows: WorkloadConcernsRow[]; total: number }> {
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
      this.db.query<WorkloadConcernsRow>(
        `SELECT r.* FROM welf_workload_concerns r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM welf_workload_concerns r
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
    workload_concernsId: string,
    fields: {
      playerId?: string;
      summary?: string;
      status?: string;
    },
  ): Promise<WorkloadConcernsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, workload_concernsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, workload_concernsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<WorkloadConcernsRow>(
      `UPDATE welf_workload_concerns
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
