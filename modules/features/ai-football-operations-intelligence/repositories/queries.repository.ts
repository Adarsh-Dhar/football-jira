import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface QueriesRow {
  id: string;
  club_id: string;
  title: string;
  user_id: string | null;
  agent_id: string | null;
  question: string | null;
  answer: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  agent_name?: string | null;
}

export interface QueriesListOptions {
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

export function toQueries(row: QueriesRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    userId: row.user_id ?? undefined,
    agentId: row.agent_id ?? undefined,
    question: row.question ?? undefined,
    answer: row.answer ?? undefined,
    agentName: row.agent_name ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Queries = ReturnType<typeof toQueries>;

export class QueriesRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    userId?: string;
    agentId?: string;
    question?: string;
    answer?: string;
    status?: string;
  }): Promise<QueriesRow> {
    const result = await this.db.query<QueriesRow>(
      `INSERT INTO aiops_queries
         (club_id, title, user_id, agent_id, question, answer, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.userId,
        input.agentId,
        input.question,
        input.answer,
        input.status ?? "received",
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create queries record");
    }
    return row;
  }

  async findById(
    clubId: string,
    queriesId: string,
  ): Promise<QueriesRow | null> {
    const result = await this.db.query<QueriesRow>(
      `SELECT r.*, a.title AS agent_name
       FROM aiops_queries r
       LEFT JOIN aiops_agents a
             ON a.club_id = r.club_id AND a.id = r.agent_id
       WHERE r.club_id = $1 AND r.id = $2`,
      [clubId, queriesId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: QueriesListOptions,
  ): Promise<{ rows: QueriesRow[]; total: number }> {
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
      this.db.query<QueriesRow>(
        `SELECT r.*, a.title AS agent_name
         FROM aiops_queries r
       LEFT JOIN aiops_agents a
                      ON a.club_id = r.club_id AND a.id = r.agent_id
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM aiops_queries r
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
    queriesId: string,
    fields: {
      title?: string;
      userId?: string;
      agentId?: string;
      question?: string;
      answer?: string;
      status?: string;
    },
  ): Promise<QueriesRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, queriesId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.userId !== undefined) {
      push("user_id", fields.userId);
    }
    if (fields.agentId !== undefined) {
      push("agent_id", fields.agentId);
    }
    if (fields.question !== undefined) {
      push("question", fields.question);
    }
    if (fields.answer !== undefined) {
      push("answer", fields.answer);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, queriesId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<QueriesRow>(
      `UPDATE aiops_queries
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
