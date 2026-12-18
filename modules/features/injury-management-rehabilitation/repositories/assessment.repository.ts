import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import { joinedInjuryName, joinedPlayerName } from "../utils/joined-names.utils.ts";

export interface AssessmentRow {
  id: string;
  club_id: string;
  injury_id: string;
  scheduled_at: string | Date;
  clinician_id: string | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  // Populated only by queries that join related tables.
  player_name?: string | null;
  injury_occurred_on?: string | Date | null;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function toAssessment(row: AssessmentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    injuryId: row.injury_id,
    scheduledAt: iso(row.scheduled_at),
    clinicianId: row.clinician_id,
    status: row.status,
    playerName: joinedPlayerName(row),
    injuryName: joinedInjuryName(row),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Assessment = ReturnType<typeof toAssessment>;

export interface AssessmentListOptions {
    status?: string;
    injuryId?: string;
    page: number;
    limit: number;
}

export class AssessmentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    injuryId: string;
    scheduledAt: string | Date;
    clinicianId?: string | null;
  }): Promise<AssessmentRow> {
    const result = await this.db.query<AssessmentRow>(
      `INSERT INTO injury_assessments
         (club_id, injury_id, scheduled_at, clinician_id)
       VALUES ($1, $2, $3::timestamptz, $4)
       RETURNING *`,
      [
input.clubId,
      input.injuryId,
      input.scheduledAt,
      input.clinicianId
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create assessment");
    }
    return row;
  }

  async findById(
    clubId: string,
    assessmentId: string,
  ): Promise<AssessmentRow | null> {
    const result = await this.db.query<AssessmentRow>(
      `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_assessments x
       LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
       WHERE x.club_id = $1 AND x.id = $2`,
      [clubId, assessmentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: AssessmentListOptions,
  ): Promise<{ rows: AssessmentRow[]; total: number }> {
    const conditions = ["x.club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`x.status = $${params.length}`);
    }
    if (options.injuryId) {
      params.push(options.injuryId);
      conditions.push(`x.injury_id = $${params.length}`);
    }
    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<AssessmentRow>(
        `SELECT x.*, p.full_name AS player_name, ij.occurred_on AS injury_occurred_on FROM injury_assessments x
         LEFT JOIN injury_injuries ij
           ON ij.club_id = x.club_id AND ij.id = x.injury_id
         LEFT JOIN squad_players p
           ON p.club_id = ij.club_id AND p.id = ij.player_id
         WHERE ${where}
         ORDER BY x.scheduled_at DESC, x.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM injury_assessments x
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
    injuryId?: string | null;
    scheduledAt?: string | Date | null;
    clinicianId?: string | null;
    status?: string | null;
    },
  ): Promise<AssessmentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, assessmentId];

    if (fields.injuryId !== undefined) {
      params.push(fields.injuryId);
      sets.push(`injury_id = $${params.length}`);
    }
    if (fields.scheduledAt !== undefined) {
      params.push(fields.scheduledAt);
      sets.push(`scheduled_at = $${params.length}::timestamptz`);
    }
    if (fields.clinicianId !== undefined) {
      params.push(fields.clinicianId);
      sets.push(`clinician_id = $${params.length}`);
    }
    if (fields.status !== undefined) {
      params.push(fields.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, assessmentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<AssessmentRow>(
      `UPDATE injury_assessments
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
