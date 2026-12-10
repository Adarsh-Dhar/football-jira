import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DelegationsRow {
  id: string;
  club_id: string;
  delegator_id: string;
  delegate_id: string;
  scope: string;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface DelegationsListOptions {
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

export function toDelegations(row: DelegationsRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    delegatorId: row.delegator_id ?? undefined,
    delegateId: row.delegate_id ?? undefined,
    scope: row.scope ?? undefined,
    startsOn: row.starts_on ?? undefined,
    endsOn: row.ends_on ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Delegations = ReturnType<typeof toDelegations>;

export class DelegationsRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    delegatorId: string;
    delegateId: string;
    scope: string;
    startsOn?: string;
    endsOn?: string;
  }): Promise<DelegationsRow> {
    const result = await this.db.query<DelegationsRow>(
      `INSERT INTO gov_delegations
         (club_id, delegator_id, delegate_id, scope, starts_on, ends_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.delegatorId,
        input.delegateId,
        input.scope,
        input.startsOn,
        input.endsOn,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create delegations record");
    }
    return row;
  }

  async findById(
    clubId: string,
    delegationsId: string,
  ): Promise<DelegationsRow | null> {
    const result = await this.db.query<DelegationsRow>(
      `SELECT * FROM gov_delegations
       WHERE club_id = $1 AND id = $2`,
      [clubId, delegationsId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: DelegationsListOptions,
  ): Promise<{ rows: DelegationsRow[]; total: number }> {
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
      this.db.query<DelegationsRow>(
        `SELECT r.* FROM gov_delegations r
         WHERE ${where}
         ORDER BY r.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM gov_delegations r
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
    delegationsId: string,
    fields: {
      delegatorId?: string;
      delegateId?: string;
      scope?: string;
      startsOn?: string;
      endsOn?: string;
      status?: string;
    },
  ): Promise<DelegationsRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, delegationsId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.delegatorId !== undefined) {
      push("delegator_id", fields.delegatorId);
    }
    if (fields.delegateId !== undefined) {
      push("delegate_id", fields.delegateId);
    }
    if (fields.scope !== undefined) {
      push("scope", fields.scope);
    }
    if (fields.startsOn !== undefined) {
      push("starts_on", fields.startsOn);
    }
    if (fields.endsOn !== undefined) {
      push("ends_on", fields.endsOn);
    }
    if (fields.status !== undefined) {
      push("status", fields.status);
    }

    if (sets.length === 0) {
      return this.findById(clubId, delegationsId);
    }

    push("updated_at", new Date().toISOString());

    const result = await this.db.query<DelegationsRow>(
      `UPDATE gov_delegations
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );

    return result.rows[0] ?? null;
  }
}
