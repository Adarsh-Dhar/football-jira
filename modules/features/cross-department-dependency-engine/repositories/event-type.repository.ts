import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DepEventTypeRow {
  id: string;
  club_id: string;
  title: string;
  event_key: string | null;
  source_module: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EventTypeListOptions {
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

export function toEventType(row: DepEventTypeRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    eventKey: row.event_key ?? undefined,
    sourceModule: row.source_module ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DepEventType = ReturnType<typeof toEventType>;

export class EventTypeRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    eventKey?: string;
    sourceModule?: string;
  }): Promise<DepEventTypeRow> {
    const result = await this.db.query<DepEventTypeRow>(
      `INSERT INTO dep_event_types
         (club_id, title, event_key, source_module)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.eventKey ?? null,
        input.sourceModule ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create event type");
    }
    return row;
  }

  async findById(
    clubId: string,
    eventTypeId: string,
  ): Promise<DepEventTypeRow | null> {
    const result = await this.db.query<DepEventTypeRow>(
      `SELECT * FROM dep_event_types
       WHERE club_id = $1 AND id = $2`,
      [clubId, eventTypeId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: EventTypeListOptions,
  ): Promise<{ rows: DepEventTypeRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DepEventTypeRow>(
        `SELECT * FROM dep_event_types
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dep_event_types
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
    eventTypeId: string,
    fields: {
      title?: string;
      eventKey?: string;
      sourceModule?: string;
      status?: string;
    },
  ): Promise<DepEventTypeRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, eventTypeId];

    const columns: Record<string, string> = {
      title: "title",
      eventKey: "event_key",
      sourceModule: "source_module",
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
      return this.findById(clubId, eventTypeId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DepEventTypeRow>(
      `UPDATE dep_event_types
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /**
   * Number of active dependency rules referencing this event
   * type - used to block retirement of in-use event types.
   */
  async countActiveRulesForEventType(
    clubId: string,
    eventTypeId: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM dep_dependency_rules
       WHERE club_id = $1 AND event_type_id = $2
         AND status = 'active'`,
      [clubId, eventTypeId],
    );
    return Number(result.rows[0]?.count ?? 0);
  }
}
