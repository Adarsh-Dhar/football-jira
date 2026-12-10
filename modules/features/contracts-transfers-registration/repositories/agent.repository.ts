import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AgentRow {
  id: string;
  club_id: string;
  title: string;
  agency: string | null;
  contact: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AgentListOptions {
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

function optIso(value: string | Date | null | undefined): string | undefined {
  return iso(value) ?? undefined;
}

export function toAgent(row: AgentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    agency: optIso(row.agency),
    contact: optIso(row.contact),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Agent = ReturnType<typeof toAgent>;

export class AgentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    agency?: string;
    contact?: string;
  }): Promise<AgentRow> {
    const result = await this.db.query<AgentRow>(
      `INSERT INTO ctr_agents
         (club_id, title, agency, contact)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.agency ?? null,
        input.contact ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create agent");
    }
    return row;
  }

  async findById(
    clubId: string,
    agentId: string,
  ): Promise<AgentRow | null> {
    const result = await this.db.query<AgentRow>(
      `SELECT * FROM ctr_agents
       WHERE club_id = $1 AND id = $2`,
      [clubId, agentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AgentListOptions,
  ): Promise<{ rows: AgentRow[]; total: number }> {
    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`r.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AgentRow>(
        `SELECT r.* FROM ctr_agents r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM ctr_agents r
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
    agentId: string,
    fields: {
      title?: string;
      agency?: string;
      contact?: string;
      status?: string;
    },
  ): Promise<AgentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, agentId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) {
      push("title", fields.title);
    }
    if (fields.agency !== undefined) {
      push("agency", fields.agency);
    }
    if (fields.contact !== undefined) {
      push("contact", fields.contact);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, agentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AgentRow>(
      `UPDATE ctr_agents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
