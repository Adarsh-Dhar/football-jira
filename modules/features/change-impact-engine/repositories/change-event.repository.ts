import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import type { ChangeEventStatus } from "../types/index.ts";

export interface ChangeEventRow {
  id: string;
  club_id: string;
  title: string;
  source_module: string;
  source_ref: string | null;
  source_entity_id: string | null;
  change_type: string;
  details: Record<string, unknown> | null;
  jira_coordination_key?: string | null;
  occurred_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ChangeEventListOptions {
  status?: string;
  changeType?: string;
  sourceModule?: string;
  sourceEntityId?: string;
  page: number;
  limit: number;
}

const CHANGE_EVENT_STATUSES = new Set<ChangeEventStatus>([
  "detected",
  "analysed",
  "actioned",
  "closed",
]);

export function isChangeEventStatus(
  value: string,
): value is ChangeEventStatus {
  return CHANGE_EVENT_STATUSES.has(value as ChangeEventStatus);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toChangeEvent(row: ChangeEventRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    sourceModule: row.source_module,
    sourceRef: row.source_ref ?? undefined,
    sourceEntityId: row.source_entity_id ?? undefined,
    changeType: row.change_type,
    details: row.details ?? undefined,
    jiraCoordinationKey: row.jira_coordination_key ?? undefined,
    occurredAt: iso(row.occurred_at),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ChangeEvent = ReturnType<typeof toChangeEvent>;

export class ChangeEventRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    sourceModule: string;
    sourceRef?: string;
    sourceEntityId?: string;
    changeType: string;
    details?: Record<string, unknown>;
    occurredAt?: string;
  }): Promise<ChangeEventRow> {
    const result = await this.db.query<ChangeEventRow>(
      `INSERT INTO impact_change_events
         (club_id, title, source_module, source_ref,
          source_entity_id, change_type, details, occurred_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.sourceModule,
        input.sourceRef ?? null,
        input.sourceEntityId ?? null,
        input.changeType,
        input.details ? JSON.stringify(input.details) : "{}",
        input.occurredAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create change event");
    }
    return row;
  }

  async findById(
    clubId: string,
    changeEventId: string,
  ): Promise<ChangeEventRow | null> {
    const result = await this.db.query<ChangeEventRow>(
      `SELECT * FROM impact_change_events
       WHERE club_id = $1 AND id = $2`,
      [clubId, changeEventId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Dedupe lookup for externally ingested events: same club,
   * source module, source reference and change type.
   */
  async findBySource(input: {
    clubId: string;
    sourceModule: string;
    sourceRef?: string;
    changeType: string;
  }): Promise<ChangeEventRow | null> {
    const result = await this.db.query<ChangeEventRow>(
      `SELECT * FROM impact_change_events
       WHERE club_id = $1
         AND source_module = $2
         AND change_type = $3
         AND source_ref IS NOT DISTINCT FROM $4
       ORDER BY created_at DESC
       LIMIT 1`,
      [
        input.clubId,
        input.sourceModule,
        input.changeType,
        input.sourceRef ?? null,
      ],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ChangeEventListOptions,
  ): Promise<{ rows: ChangeEventRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) add("status = ?", options.status);
    if (options.changeType) add("change_type = ?", options.changeType);
    if (options.sourceModule) {
      add("source_module = ?", options.sourceModule);
    }
    if (options.sourceEntityId) {
      add("source_entity_id = ?", options.sourceEntityId);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ChangeEventRow>(
        `SELECT * FROM impact_change_events
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM impact_change_events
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
    changeEventId: string,
    fields: {
      title?: string;
      sourceModule?: string;
      sourceRef?: string | null;
      sourceEntityId?: string | null;
      changeType?: string;
      details?: Record<string, unknown> | null;
      occurredAt?: string | null;
      status?: ChangeEventStatus;
    },
  ): Promise<ChangeEventRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, changeEventId];

    const assign = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.title !== undefined) assign("title", fields.title);
    if (fields.sourceModule !== undefined) {
      assign("source_module", fields.sourceModule);
    }
    if (fields.sourceRef !== undefined) {
      assign("source_ref", fields.sourceRef);
    }
    if (fields.sourceEntityId !== undefined) {
      assign("source_entity_id", fields.sourceEntityId);
    }
    if (fields.changeType !== undefined) {
      assign("change_type", fields.changeType);
    }
    if (fields.details !== undefined) {
      // details is NOT NULL jsonb: clearing it writes an empty
      // object rather than NULL.
      params.push(
        fields.details ? JSON.stringify(fields.details) : "{}",
      );
      sets.push(`details = $${params.length}::jsonb`);
    }
    if (fields.occurredAt !== undefined) {
      assign("occurred_at", fields.occurredAt);
    }
    if (fields.status !== undefined) assign("status", fields.status);

    if (sets.length === 0) {
      return this.findById(clubId, changeEventId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ChangeEventRow>(
      `UPDATE impact_change_events
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
