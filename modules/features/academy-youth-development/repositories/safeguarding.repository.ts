import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface SafeguardingCaseRow {
  id: string;
  club_id: string;
  case_reference: string;
  player_id: string | null;
  reporter_id: string | null;
  category: string;
  severity: string;
  status: string;
  summary: string | null;
  restricted_details: string | null;
  assigned_to: string | null;
  immediate_risk: boolean;
  subject_staff_id: string | null;
  occurred_at: string | Date | null;
  notes: string | null;
  opened_at: string | Date;
  closed_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface SafeguardingActionRow {
  id: string;
  club_id: string;
  case_id: string;
  action: string;
  notes: string | null;
  actor_id: string | null;
  created_at: string | Date;
}

export interface SafeguardingReviewRow {
  id: string;
  club_id: string;
  case_id: string;
  outcome: string;
  notes: string | null;
  reviewer_id: string;
  review_date: string | Date;
  created_at: string | Date;
}

export interface AuditLogRow {
  id: string;
  club_id: string | null;
  actor_id: string | null;
  actor_type: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  outcome: string;
  request_id: string | null;
  metadata: unknown;
  created_at: string | Date;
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

export function toSafeguardingCase(row: SafeguardingCaseRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    caseReference: row.case_reference,
    playerId: row.player_id ?? undefined,
    reporterId: row.reporter_id ?? undefined,
    category: row.category,
    severity: row.severity,
    status: row.status,
    summary: row.summary ?? undefined,
    restrictedDetails: row.restricted_details ?? undefined,
    assignedTo: row.assigned_to ?? undefined,
    immediateRisk: row.immediate_risk,
    subjectStaffId: row.subject_staff_id ?? undefined,
    occurredAt: iso(row.occurred_at) ?? undefined,
    notes: row.notes ?? undefined,
    openedAt: iso(row.opened_at),
    closedAt: iso(row.closed_at) ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type SafeguardingCase = ReturnType<typeof toSafeguardingCase>;

export function toSafeguardingAction(row: SafeguardingActionRow) {
  return {
    id: row.id,
    caseId: row.case_id,
    action: row.action,
    notes: row.notes ?? undefined,
    actorId: row.actor_id ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export function toSafeguardingReview(row: SafeguardingReviewRow) {
  return {
    id: row.id,
    caseId: row.case_id,
    outcome: row.outcome,
    notes: row.notes ?? undefined,
    reviewerId: row.reviewer_id,
    reviewDate: isoDate(row.review_date),
    createdAt: iso(row.created_at),
  };
}

export function toAuditEntry(row: AuditLogRow) {
  return {
    id: row.id,
    actorId: row.actor_id ?? undefined,
    actorType: row.actor_type,
    action: row.action,
    resourceType: row.resource_type,
    resourceId: row.resource_id ?? undefined,
    outcome: row.outcome,
    requestId: row.request_id ?? undefined,
    metadata: row.metadata ?? undefined,
    createdAt: iso(row.created_at),
  };
}

export interface CaseListOptions {
  status?: string;
  category?: string;
  page: number;
  limit: number;
}

export class SafeguardingRepository {
  constructor(private readonly db: SqlClient) {}

  async createCase(input: {
    clubId: string;
    caseReference: string;
    playerId?: string;
    reporterId?: string;
    category: string;
    severity: string;
    summary: string;
    immediateRisk?: boolean;
    subjectStaffId?: string;
    occurredAt?: string;
  }): Promise<SafeguardingCaseRow> {
    const result = await this.db.query<SafeguardingCaseRow>(
      `INSERT INTO safeguarding_cases
         (club_id, case_reference, player_id, reporter_id,
          category, severity, status, summary,
          immediate_risk, subject_staff_id, occurred_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'open', $7, $8, $9,
               $10::timestamptz)
       RETURNING *`,
      [
        input.clubId,
        input.caseReference,
        input.playerId ?? null,
        input.reporterId ?? null,
        input.category,
        input.severity,
        input.summary,
        input.immediateRisk ?? false,
        input.subjectStaffId ?? null,
        input.occurredAt ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create safeguarding case");
    }
    return row;
  }

  async findCaseById(
    clubId: string,
    caseId: string,
  ): Promise<SafeguardingCaseRow | null> {
    const result = await this.db.query<SafeguardingCaseRow>(
      `SELECT * FROM safeguarding_cases
       WHERE club_id = $1 AND id = $2`,
      [clubId, caseId],
    );
    return result.rows[0] ?? null;
  }

  async listCases(
    clubId: string,
    options: CaseListOptions,
  ): Promise<{ rows: SafeguardingCaseRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    if (options.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    if (options.category) {
      params.push(options.category);
      conditions.push(`category = $${params.length}`);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<SafeguardingCaseRow>(
        `SELECT * FROM safeguarding_cases
         WHERE ${where}
         ORDER BY opened_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM safeguarding_cases
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async updateCase(
    clubId: string,
    caseId: string,
    fields: {
      status?: string;
      notes?: string | null;
      assignedTo?: string | null;
      summary?: string;
      restrictedDetails?: string | null;
    },
  ): Promise<SafeguardingCaseRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, caseId];

    const columns: Record<string, string> = {
      status: "status",
      notes: "notes",
      assignedTo: "assigned_to",
      summary: "summary",
      restrictedDetails: "restricted_details",
    };

    for (const [key, column] of Object.entries(columns)) {
      const value = fields[key as keyof typeof fields];
      if (value !== undefined) {
        params.push(value);
        sets.push(`${column} = $${params.length}`);
      }
    }

    if (fields.status === "resolved" || fields.status === "closed") {
      params.push(new Date().toISOString());
      sets.push(`closed_at = COALESCE(closed_at, $${params.length}::timestamptz)`);
    }

    if (sets.length === 0) {
      return this.findCaseById(clubId, caseId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<SafeguardingCaseRow>(
      `UPDATE safeguarding_cases
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  async addAction(input: {
    clubId: string;
    caseId: string;
    action: string;
    notes?: string;
    actorId?: string;
  }): Promise<SafeguardingActionRow> {
    const result = await this.db.query<SafeguardingActionRow>(
      `INSERT INTO safeguarding_actions
         (club_id, case_id, action, notes, actor_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.caseId,
        input.action,
        input.notes ?? null,
        input.actorId ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record safeguarding action");
    }
    return row;
  }

  async listActions(
    clubId: string,
    caseId: string,
  ): Promise<SafeguardingActionRow[]> {
    const result = await this.db.query<SafeguardingActionRow>(
      `SELECT * FROM safeguarding_actions
       WHERE club_id = $1 AND case_id = $2
       ORDER BY created_at`,
      [clubId, caseId],
    );
    return result.rows;
  }

  async addReview(input: {
    clubId: string;
    caseId: string;
    outcome: string;
    notes?: string;
    reviewerId: string;
  }): Promise<SafeguardingReviewRow> {
    const result = await this.db.query<SafeguardingReviewRow>(
      `INSERT INTO safeguarding_reviews
         (club_id, case_id, outcome, notes, reviewer_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        input.clubId,
        input.caseId,
        input.outcome,
        input.notes ?? null,
        input.reviewerId,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to record safeguarding review");
    }
    return row;
  }

  async listReviews(
    clubId: string,
    caseId: string,
  ): Promise<SafeguardingReviewRow[]> {
    const result = await this.db.query<SafeguardingReviewRow>(
      `SELECT * FROM safeguarding_reviews
       WHERE club_id = $1 AND case_id = $2
       ORDER BY review_date DESC, created_at DESC`,
      [clubId, caseId],
    );
    return result.rows;
  }

  async listAuditHistory(
    clubId: string,
    caseId: string,
  ): Promise<AuditLogRow[]> {
    const result = await this.db.query<AuditLogRow>(
      `SELECT * FROM audit_logs
       WHERE club_id = $1
         AND resource_type = 'safeguarding_case'
         AND resource_id = $2
       ORDER BY created_at DESC
       LIMIT 200`,
      [clubId, caseId],
    );
    return result.rows;
  }
}
