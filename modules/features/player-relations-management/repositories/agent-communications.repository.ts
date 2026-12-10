import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface AgentCommunicationsRow {
  id: string;
  club_id: string;
  player_id: string;
  agent_ref: string | null;
  summary: string | null;
  occurred_on: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AgentCommunicationsListOptions {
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

export function toAgentCommunications(row: AgentCommunicationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    agentRef: row.agent_ref ?? undefined,
    summary: row.summary ?? undefined,
    occurredOn: row.occurred_on ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type AgentCommunications = ReturnType<typeof toAgentCommunications>;

export class AgentCommunicationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    agentRef?: string;
    summary?: string;
    occurredOn?: string;
  }): Promise<AgentCommunicationsRow> {
    const result = await this.db.query<AgentCommunicationsRow>(
      `INSERT INTO rel_agent_communications
         (club_id, player_id, agent_ref, summary, occurred_on)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.agentRef,
        input.summary,
        input.occurredOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create agent-communications record");
    }
    return row;
  }

  async findById(
    clubId: string,
    agent_communicationsId: string,
  ): Promise<AgentCommunicationsRow | null> {
    const result = await this.db.query<AgentCommunicationsRow>(
      `SELECT * FROM rel_agent_communications
       WHERE club_id = $1 AND id = $2`,
      [clubId, agent_communicationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AgentCommunicationsListOptions,
  ): Promise<{ rows: AgentCommunicationsRow[]; total: number }> {
    const limit = options.limit;
    const offset = (options.page - 1) * options.limit;

    const conditions = ["r.club_id = $1"];
    const params: unknown[] = [clubId];

    const where = conditions.join(" AND ");

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AgentCommunicationsRow>(
        `SELECT r.* FROM rel_agent_communications r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM rel_agent_communications r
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
    agent_communicationsId: string,
    fields: {
      playerId?: string;
      agentRef?: string;
      summary?: string;
      occurredOn?: string;
    },
  ): Promise<AgentCommunicationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, agent_communicationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.agentRef !== undefined) {
      push("agent_ref", fields.agentRef);
    }
    if (fields.summary !== undefined) {
      push("summary", fields.summary);
    }
    if (fields.occurredOn !== undefined) {
      push("occurred_on", fields.occurredOn);
    }

    if (sets.length === 0) {
      return this.findById(clubId, agent_communicationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<AgentCommunicationsRow>(
      `UPDATE rel_agent_communications
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
