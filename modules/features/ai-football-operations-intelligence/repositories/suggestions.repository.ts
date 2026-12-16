import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface SuggestionsRow {
  id: string;
  club_id: string;
  title: string;
  agent_id: string | null;
  rationale: string | null;
  explanation?: string | null;
  category?: string | null;
  supporting_refs?: unknown;
  decided_by_id: string | null;
  decided_at: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SuggestionsListOptions {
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

export function toSuggestions(row: SuggestionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    agentId: row.agent_id ?? undefined,
    rationale: row.rationale ?? undefined,
    explanation: row.explanation ?? undefined,
    category: row.category ?? undefined,
    supportingRefs: parseSupportingRefs(row.supporting_refs),
    decidedById: row.decided_by_id ?? undefined,
    decidedAt: iso(row.decided_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Suggestions = ReturnType<typeof toSuggestions>;

/** jsonb columns arrive parsed from pg but as text from fakes/tests. */
function parseSupportingRefs(value: unknown): unknown[] | undefined {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export class SuggestionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    agentId?: string;
    rationale?: string;
    explanation?: string;
    category?: string;
    supportingRefs?: unknown[];
    decidedById?: string;
    decidedAt?: string;
  }): Promise<SuggestionsRow> {
    const result = await this.db.query<SuggestionsRow>(
      `INSERT INTO aiops_suggestions
         (club_id, title, agent_id, rationale, explanation, category,
          supporting_refs, decided_by_id, decided_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.agentId,
        input.rationale,
        input.explanation ?? null,
        input.category ?? null,
        input.supportingRefs ? JSON.stringify(input.supportingRefs) : null,
        input.decidedById,
        input.decidedAt,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create suggestions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    suggestionsId: string,
  ): Promise<SuggestionsRow | null> {
    const result = await this.db.query<SuggestionsRow>(
      `SELECT * FROM aiops_suggestions
       WHERE club_id = $1 AND id = $2`,
      [clubId, suggestionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: SuggestionsListOptions,
  ): Promise<{ rows: SuggestionsRow[]; total: number }> {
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
      this.db.query<SuggestionsRow>(
        `SELECT r.* FROM aiops_suggestions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM aiops_suggestions r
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
    suggestionsId: string,
    fields: {
      title?: string;
      agentId?: string;
      rationale?: string;
      decidedById?: string;
      decidedAt?: string;
      status?: string;
    },
  ): Promise<SuggestionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, suggestionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.agentId !== undefined) {
      push("agent_id", fields.agentId);
    }
    if (fields.rationale !== undefined) {
      push("rationale", fields.rationale);
    }
    if (fields.decidedById !== undefined) {
      push("decided_by_id", fields.decidedById);
    }
    if (fields.decidedAt !== undefined) {
      push("decided_at", fields.decidedAt);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, suggestionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<SuggestionsRow>(
      `UPDATE aiops_suggestions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
