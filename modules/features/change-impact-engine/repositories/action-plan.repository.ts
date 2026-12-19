import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { databaseError } from "../errors/index.ts";
import type { ActionPlanStatus } from "../types/index.ts";

export interface ActionPlanRow {
  id: string;
  club_id: string;
  assessment_id: string;
  title: string;
  owner_id: string | null;
  department_key: string | null;
  due_on: string | Date | null;
  jira_issue_key: string | null;
  jira_approval_token: string | null;
  jira_approval_actor_id: string | null;
  jira_approval_started_at: string | Date | null;
  jira_status?: string | null;
  jira_status_category?: string | null;
  jira_assignee_account_id?: string | null;
  jira_due_on?: string | Date | null;
  jira_synced_at?: string | Date | null;
  jira_needs_review?: boolean | null;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ActionPlanListOptions {
  assessmentId?: string;
  status?: string;
  ownerId?: string;
  sourceModule?: string;
  page: number;
  limit: number;
}

const ACTION_PLAN_STATUSES = new Set<ActionPlanStatus>([
  "open",
  "in_progress",
  "waiting",
  "done",
  "cancelled",
]);

export function isActionPlanStatus(
  value: string,
): value is ActionPlanStatus {
  return ACTION_PLAN_STATUSES.has(value as ActionPlanStatus);
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toActionPlan(row: ActionPlanRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    assessmentId: row.assessment_id,
    title: row.title,
    ownerId: row.owner_id ?? undefined,
    departmentKey: row.department_key ?? undefined,
    dueOn:
      row.due_on instanceof Date
        ? row.due_on.toISOString().slice(0, 10)
        : row.due_on
          ? String(row.due_on).slice(0, 10)
          : undefined,
    jiraIssueKey: row.jira_issue_key ?? undefined,
    jiraStatus: row.jira_status ?? undefined,
    jiraStatusCategory: row.jira_status_category ?? undefined,
    jiraAssigneeAccountId: row.jira_assignee_account_id ?? undefined,
    jiraDueOn: row.jira_due_on ? String(row.jira_due_on instanceof Date ? row.jira_due_on.toISOString() : row.jira_due_on).slice(0, 10) : undefined,
    jiraSyncedAt: iso(row.jira_synced_at),
    jiraNeedsReview: row.jira_needs_review ?? false,
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type ActionPlan = ReturnType<typeof toActionPlan>;

export class ActionPlanRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    assessmentId: string;
    title: string;
    ownerId?: string;
    departmentKey?: string;
    dueOn?: string;
  }): Promise<ActionPlanRow> {
    const result = await this.db.query<ActionPlanRow>(
      `INSERT INTO impact_action_plans
         (club_id, assessment_id, title, owner_id, department_key,
          due_on)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.clubId,
        input.assessmentId,
        input.title,
        input.ownerId ?? null,
        input.departmentKey ?? null,
        input.dueOn ?? null,
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create action plan");
    }
    return row;
  }

  async findById(
    clubId: string,
    actionPlanId: string,
  ): Promise<ActionPlanRow | null> {
    const result = await this.db.query<ActionPlanRow>(
      `SELECT * FROM impact_action_plans
       WHERE club_id = $1 AND id = $2`,
      [clubId, actionPlanId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ActionPlanListOptions,
  ): Promise<{ rows: ActionPlanRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.assessmentId) {
      add("assessment_id = ?", options.assessmentId);
    }
    if (options.status) add("status = ?", options.status);
    if (options.ownerId) add("owner_id = ?", options.ownerId);
    if (options.sourceModule) {
      // Action plans belong to assessments; the assessment belongs
      // to a change event. Filtering by the change event's source
      // module keeps foreign-module plans out of the matchday
      // Action Queue.
      params.push(options.sourceModule);
      conditions.push(
        `EXISTS (
           SELECT 1
           FROM impact_impact_assessments assessment
           JOIN impact_change_events change_event
             ON change_event.id = assessment.change_event_id
            AND change_event.club_id = assessment.club_id
           WHERE assessment.id = impact_action_plans.assessment_id
             AND change_event.source_module = $${params.length}
         )`,
      );
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<ActionPlanRow>(
        `SELECT * FROM impact_action_plans
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM impact_action_plans
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  /**
   * Atomically reserve the Jira-approval slot for a plan. The
   * conditional WHERE makes the reservation safe under
   * concurrency: a second approver's UPDATE matches no row while
   * ANY fresh lock exists - including one held by the same actor,
   * so two browser sessions cannot race. Re-acquisition is only
   * possible by presenting the existing reservation token (a
   * genuine retry) or after the lock goes stale.
   */
  async acquireApprovalLock(input: {
    clubId: string;
    actionPlanId: string;
    actorId: string;
    token: string;
    /** Existing reservation token when retrying a held lock. */
    resumeToken?: string;
  }): Promise<ActionPlanRow | null> {
    const now = new Date().toISOString();
    const result = await this.db.query<ActionPlanRow>(
      `UPDATE impact_action_plans
       SET jira_approval_token = $3,
           jira_approval_actor_id = $4,
           jira_approval_started_at = $5,
           updated_at = $5
       WHERE club_id = $1 AND id = $2
         AND jira_issue_key IS NULL
         AND status NOT IN ('done', 'cancelled')
         AND (
           jira_approval_started_at IS NULL
           OR jira_approval_started_at < now() - interval '10 minutes'
           OR ($6::uuid IS NOT NULL AND jira_approval_token = $6::uuid)
         )
       RETURNING *`,
      [
        input.clubId,
        input.actionPlanId,
        input.token,
        input.actorId,
        now,
        input.resumeToken ?? null,
      ],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Atomic rejection. The conditional WHERE is what makes reject and
   * approve mutually exclusive: it matches no row while a live
   * approval reservation exists, once a Jira issue is linked, or when
   * the plan is already terminal. Pairs with acquireApprovalLock,
   * which refuses terminal plans, so whichever statement commits
   * first wins and the other sees zero rows.
   */
  async cancelIfNoLiveApproval(
    clubId: string,
    actionPlanId: string,
  ): Promise<ActionPlanRow | null> {
    const result = await this.db.query<ActionPlanRow>(
      `UPDATE impact_action_plans
       SET status = $3, jira_approval_token = NULL,
           jira_approval_actor_id = NULL,
           jira_approval_started_at = NULL, updated_at = $4
       WHERE club_id = $1 AND id = $2
         AND status IN ('open', 'in_progress', 'waiting')
         AND jira_issue_key IS NULL
         AND (
           jira_approval_started_at IS NULL
           OR jira_approval_started_at < now() - interval '10 minutes'
         )
       RETURNING *`,
      [clubId, actionPlanId, "cancelled", new Date().toISOString()],
    );
    return result.rows[0] ?? null;
  }

  async update(
    clubId: string,
    actionPlanId: string,
    fields: {
      assessmentId?: string;
      title?: string;
      ownerId?: string | null;
      dueOn?: string | null;
      jiraIssueKey?: string | null;
      status?: ActionPlanStatus;
      departmentKey?: string | null;
      /** Set to clear the Jira approval reservation. */
      clearApprovalLock?: boolean;
    },
  ): Promise<ActionPlanRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, actionPlanId];

    const assign = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (fields.assessmentId !== undefined) {
      assign("assessment_id", fields.assessmentId);
    }
    if (fields.title !== undefined) assign("title", fields.title);
    if (fields.ownerId !== undefined) assign("owner_id", fields.ownerId);
    if (fields.dueOn !== undefined) assign("due_on", fields.dueOn);
    if (fields.jiraIssueKey !== undefined) {
      assign("jira_issue_key", fields.jiraIssueKey);
      // Persisting the authoritative key always releases the
      // approval reservation held by the approver.
      assign("jira_approval_token", null);
      assign("jira_approval_actor_id", null);
      assign("jira_approval_started_at", null);
    }
    if (fields.status !== undefined) assign("status", fields.status);
    if (fields.departmentKey !== undefined) {
      assign("department_key", fields.departmentKey);
    }
    if (fields.clearApprovalLock) {
      assign("jira_approval_token", null);
      assign("jira_approval_actor_id", null);
      assign("jira_approval_started_at", null);
    }

    if (sets.length === 0) {
      return this.findById(clubId, actionPlanId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<ActionPlanRow>(
      `UPDATE impact_action_plans
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2${
         // Persisting a first Jira link must never resurrect or
         // decorate a plan that was cancelled/completed meanwhile.
         fields.jiraIssueKey ? " AND status NOT IN ('done', 'cancelled')" : ""
       }
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }
}
