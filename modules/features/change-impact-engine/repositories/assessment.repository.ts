import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import type { AssessmentStatus } from "../types/index.ts";

export interface ImpactAssessmentRow {
  id: string;
  club_id: string;
  change_event_id: string;
  summary: string | null;
  severity: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface AssessmentListOptions {
  changeEventId?: string;
  status?: string;
  page: number;
  limit: number;
}

const ASSESSMENT_STATUSES = new Set<AssessmentStatus>([
  "draft",
  "complete",
]);

export function isAssessmentStatus(
  value: string,
): value is AssessmentStatus {
  return ASSESSMENT_STATUSES.has(value as AssessmentStatus);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toAssessment(row: ImpactAssessmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    changeEventId: row.change_event_id,
    summary: row.summary ?? undefined,
    severity: row.severity ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ImpactAssessment = ReturnType<typeof toAssessment>;

export class AssessmentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    changeEventId: string;
    summary?: string;
    severity?: string;
  }): Promise<ImpactAssessmentRow> {
    const result = await this.db.query<ImpactAssessmentRow>(
      `INSERT INTO impact_impact_assessments
         (club_id, change_event_id, summary, severity)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.clubId,
        input.changeEventId,
        input.summary ?? null,
        input.severity ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create impact assessment");
    }
    return row;
  }

  async findById(
    clubId: string,
    assessmentId: string,
  ): Promise<ImpactAssessmentRow | null> {
    const result = await this.db.query<ImpactAssessmentRow>(
      `SELECT * FROM impact_impact_assessments
       WHERE club_id = $1 AND id = $2`,
      [clubId, assessmentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AssessmentListOptions,
  ): Promise<{ rows: ImpactAssessmentRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.changeEventId) {
      add("change_event_id = ?", options.changeEventId);
    }
    if (options.status) add("status = ?", options.status);

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ImpactAssessmentRow>(
        `SELECT * FROM impact_impact_assessments
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM impact_impact_assessments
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
    assessmentId: string,
    fields: {
      summary?: string | null;
      severity?: string | null;
      status?: AssessmentStatus;
    },
  ): Promise<ImpactAssessmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, assessmentId];

    const assign = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.summary !== undefined) assign("summary", fields.summary);
    if (fields.severity !== undefined) {
      assign("severity", fields.severity);
    }
    if (fields.status !== undefined) assign("status", fields.status);

    if (sets.length === 0) {
      return this.findById(clubId, assessmentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ImpactAssessmentRow>(
      `UPDATE impact_impact_assessments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
