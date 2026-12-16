import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface ProposedActionsRow {
  id: string;
  club_id: string;
  title: string;
  run_id: string | null;
  action_type: string | null;
  decided_by_id: string | null;
  status: string;
  payload?: unknown;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ProposedActionsListOptions {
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

export function toProposedActions(row: ProposedActionsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title ?? undefined,
    runId: row.run_id ?? undefined,
    actionType: row.action_type ?? undefined,
    decidedById: row.decided_by_id ?? undefined,
    status: row.status,
    payload: row.payload ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ProposedActions = ReturnType<typeof toProposedActions>;

export class ProposedActionsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    runId?: string;
    actionType?: string;
    decidedById?: string;
    payload?: unknown;
  }): Promise<ProposedActionsRow> {
    const result = await this.db.query<ProposedActionsRow>(
      `INSERT INTO autom_proposed_actions
         (club_id, title, run_id, action_type, decided_by_id, payload)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.runId,
        input.actionType,
        input.decidedById,
        input.payload === undefined ? null : JSON.stringify(input.payload),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create proposed-actions record");
    }
    return row;
  }

  async findById(
    clubId: string,
    proposed_actionsId: string,
  ): Promise<ProposedActionsRow | null> {
    const result = await this.db.query<ProposedActionsRow>(
      `SELECT * FROM autom_proposed_actions
       WHERE club_id = $1 AND id = $2`,
      [clubId, proposed_actionsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ProposedActionsListOptions,
  ): Promise<{ rows: ProposedActionsRow[]; total: number }> {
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
      this.db.query<ProposedActionsRow>(
        `SELECT r.* FROM autom_proposed_actions r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM autom_proposed_actions r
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
    proposed_actionsId: string,
    fields: {
      title?: string;
      runId?: string;
      actionType?: string;
      decidedById?: string;
      status?: string;
    },
  ): Promise<ProposedActionsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, proposed_actionsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.runId !== undefined) {
      push("run_id", fields.runId);
    }
    if (fields.actionType !== undefined) {
      push("action_type", fields.actionType);
    }
    if (fields.decidedById !== undefined) {
      push("decided_by_id", fields.decidedById);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, proposed_actionsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<ProposedActionsRow>(
      `UPDATE autom_proposed_actions
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
