import type { SqlClient } from "../database/index.ts";
import { databaseError } from "../errors/index.ts";

export interface DepOccurrenceRow {
  id: string;
  club_id: string;
  title: string;
  event_type_id: string | null;
  subject_id: string | null;
  occurred_at: string | Date | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface OccurrenceListOptions {
  status?: string;
  eventTypeId?: string;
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

export function toOccurrence(row: DepOccurrenceRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    title: row.title,
    eventTypeId: row.event_type_id ?? undefined,
    subjectId: row.subject_id ?? undefined,
    occurredAt: iso(row.occurred_at) ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type DepOccurrence = ReturnType<typeof toOccurrence>;

export class OccurrenceRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    title: string;
    eventTypeId?: string;
    subjectId?: string;
    occurredAt?: string;
  }): Promise<DepOccurrenceRow> {
    const result = await this.db.query<DepOccurrenceRow>(
      `INSERT INTO dep_occurrences
         (club_id, title, event_type_id, subject_id, occurred_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.title,
        input.eventTypeId ?? null,
        input.subjectId ?? null,
        input.occurredAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create occurrence");
    }
    return row;
  }

  async findById(
    clubId: string,
    occurrenceId: string,
  ): Promise<DepOccurrenceRow | null> {
    const result = await this.db.query<DepOccurrenceRow>(
      `SELECT * FROM dep_occurrences
       WHERE club_id = $1 AND id = $2`,
      [clubId, occurrenceId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: OccurrenceListOptions,
  ): Promise<{ rows: DepOccurrenceRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    if (options.eventTypeId) {
      params.push(options.eventTypeId);
      conditions.push(`event_type_id = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<DepOccurrenceRow>(
        `SELECT * FROM dep_occurrences
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM dep_occurrences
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
    occurrenceId: string,
    fields: {
      title?: string;
      eventTypeId?: string;
      subjectId?: string;
      occurredAt?: string;
      status?: string;
    },
  ): Promise<DepOccurrenceRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, occurrenceId];

    const columns: Record<string, string> = {
      title: "title",
      eventTypeId: "event_type_id",
      subjectId: "subject_id",
      occurredAt: "occurred_at",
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
      return this.findById(clubId, occurrenceId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<DepOccurrenceRow>(
      `UPDATE dep_occurrences
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /**
   * Received occurrences whose occurred_at is due (or unset),
   * oldest first - the dispatch queue drained by jobs.
   */
  async listPendingDispatch(
    clubId: string,
    nowIso: string,
    limit: number,
  ): Promise<DepOccurrenceRow[]> {
    const result = await this.db.query<DepOccurrenceRow>(
      `SELECT * FROM dep_occurrences
       WHERE club_id = $1 AND status = 'received'
         AND (occurred_at IS NULL OR occurred_at <= $2)
       ORDER BY occurred_at NULLS FIRST, created_at
       LIMIT $3`,
      [clubId, nowIso, limit],
    );
    return result.rows;
  }

  /** Failed occurrences eligible for a dispatch retry. */
  async listFailed(
    clubId: string,
    limit: number,
  ): Promise<DepOccurrenceRow[]> {
    const result = await this.db.query<DepOccurrenceRow>(
      `SELECT * FROM dep_occurrences
       WHERE club_id = $1 AND status = 'failed'
       ORDER BY updated_at
       LIMIT $2`,
      [clubId, limit],
    );
    return result.rows;
  }
}
