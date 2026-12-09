import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface TrialRow {
  id: string;
  club_id: string;
  player_id: string | null;
  guardian_id: string | null;
  applicant_name: string;
  applicant_email: string;
  applicant_phone: string | null;
  date_of_birth: string | Date;
  position: string | null;
  current_club: string | null;
  status: string;
  scheduled_at: string | Date | null;
  outcome: string | null;
  outcome_notes: string | null;
  evaluator_ids: string[] | null;
  guardian_name: string | null;
  notes: string | null;
  applied_at: string | Date;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TrialFeedbackRow {
  id: string;
  club_id: string;
  trial_id: string;
  assessor_id: string;
  scores: unknown;
  technical_notes: string | null;
  tactical_notes: string | null;
  physical_notes: string | null;
  recommendation: string | null;
  source: string;
  notes: string | null;
  submitted_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TrialListOptions {
  status?: string;
  decision?: string;
  search?: string;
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

function isoDate(value: string | Date | null | undefined): string | null {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

function parseJson(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function toTrial(row: TrialRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id ?? undefined,
    guardianId: row.guardian_id ?? undefined,
    applicantName: row.applicant_name,
    applicantEmail: row.applicant_email,
    applicantPhone: row.applicant_phone ?? undefined,
    dateOfBirth: isoDate(row.date_of_birth),
    position: row.position ?? undefined,
    currentClub: row.current_club ?? undefined,
    status: row.status,
    scheduledAt: iso(row.scheduled_at) ?? undefined,
    outcome: row.outcome ?? undefined,
    outcomeNotes: row.outcome_notes ?? undefined,
    evaluatorIds: row.evaluator_ids ?? [],
    guardianName: row.guardian_name ?? undefined,
    notes: row.notes ?? undefined,
    appliedAt: iso(row.applied_at),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Trial = ReturnType<typeof toTrial>;

export function toTrialFeedback(row: TrialFeedbackRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    trialId: row.trial_id,
    assessorId: row.assessor_id,
    source: row.source,
    scores: parseJson(row.scores),
    technicalNotes: row.technical_notes ?? undefined,
    tacticalNotes: row.tactical_notes ?? undefined,
    physicalNotes: row.physical_notes ?? undefined,
    recommendation: row.recommendation ?? undefined,
    notes: row.notes ?? undefined,
    submittedAt: iso(row.submitted_at) ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export class TrialRepository {
  constructor(private readonly db: SqlClient) {}

  async createApplication(input: {
    clubId: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    guardianName: string;
    guardianEmail: string;
    guardianPhone?: string;
    notes?: string;
  }): Promise<TrialRow> {
    const result = await this.db.query<TrialRow>(
      `INSERT INTO trials
         (club_id, applicant_name, applicant_email,
          applicant_phone, date_of_birth, guardian_name,
          notes, status)
       VALUES ($1, $2, $3, $4, $5::date, $6, $7, 'applied')
       RETURNING *`,
      [
        input.clubId,
        `${input.firstName} ${input.lastName}`.trim(),
        input.guardianEmail,
        input.guardianPhone ?? null,
        input.dateOfBirth,
        input.guardianName,
        input.notes ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create trial application");
    }
    return row;
  }

  async findDuplicateApplication(
    clubId: string,
    email: string,
  ): Promise<TrialRow | null> {
    const result = await this.db.query<TrialRow>(
      `SELECT * FROM trials
       WHERE club_id = $1 AND lower(applicant_email) = lower($2)
         AND status IN ('applied', 'invited', 'attended')
       ORDER BY created_at DESC
       LIMIT 1`,
      [clubId, email],
    );
    return result.rows[0] ?? null;
  }

  async findById(
    clubId: string,
    trialId: string,
  ): Promise<TrialRow | null> {
    const result = await this.db.query<TrialRow>(
      `SELECT * FROM trials
       WHERE club_id = $1 AND id = $2`,
      [clubId, trialId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: TrialListOptions,
  ): Promise<{ rows: TrialRow[]; total: number }> {
    const conditions = ["t.club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.status) {
      add("t.status = ?", options.status);
    }
    if (options.decision) {
      add("t.outcome = ?", options.decision);
    }
    if (options.search) {
      params.push(`%${options.search}%`);
      conditions.push(
        `(t.applicant_name ILIKE $${params.length} OR t.applicant_email ILIKE $${params.length})`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<TrialRow>(
        `SELECT t.* FROM trials t
         WHERE ${where}
         ORDER BY t.applied_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM trials t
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
    trialId: string,
    fields: {
      status?: string;
      scheduledAt?: string | null;
      outcome?: string | null;
      outcomeNotes?: string | null;
      evaluatorIds?: string[];
      playerId?: string | null;
      guardianId?: string | null;
      position?: string | null;
    },
  ): Promise<TrialRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, trialId];

    const push = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.status !== undefined) {
      push("status", fields.status);
    }
    if (fields.scheduledAt !== undefined) {
      push("scheduled_at", fields.scheduledAt);
    }
    if (fields.outcome !== undefined) {
      push("outcome", fields.outcome);
    }
    if (fields.outcomeNotes !== undefined) {
      push("outcome_notes", fields.outcomeNotes);
    }
    if (fields.evaluatorIds !== undefined) {
      push("evaluator_ids", fields.evaluatorIds);
    }
    if (fields.playerId !== undefined) {
      push("player_id", fields.playerId);
    }
    if (fields.guardianId !== undefined) {
      push("guardian_id", fields.guardianId);
    }
    if (fields.position !== undefined) {
      push("position", fields.position);
    }

    if (sets.length === 0) {
      return this.findById(clubId, trialId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<TrialRow>(
      `UPDATE trials
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addFeedback(input: {
    clubId: string;
    trialId: string;
    assessorId: string;
    scores?: Record<string, number>;
    notes?: string;
    source: string;
  }): Promise<TrialFeedbackRow> {
    const result = await this.db.query<TrialFeedbackRow>(
      `INSERT INTO trial_feedback
         (club_id, trial_id, assessor_id, scores, notes,
          source, submitted_at)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, now())
       RETURNING *`,
      [
        input.clubId,
        input.trialId,
        input.assessorId,
        JSON.stringify(input.scores ?? {}),
        input.notes ?? null,
        input.source,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record trial feedback");
    }
    return row;
  }

  async listFeedback(
    clubId: string,
    trialId: string,
  ): Promise<TrialFeedbackRow[]> {
    const result = await this.db.query<TrialFeedbackRow>(
      `SELECT * FROM trial_feedback
       WHERE club_id = $1 AND trial_id = $2
       ORDER BY created_at`,
      [clubId, trialId],
    );
    return result.rows;
  }

  async countFeedback(
    clubId: string,
    trialId: string,
  ): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM trial_feedback
       WHERE club_id = $1 AND trial_id = $2`,
      [clubId, trialId],
    );
    return Number(result.rows[0]?.count ?? 0);
  }
}
