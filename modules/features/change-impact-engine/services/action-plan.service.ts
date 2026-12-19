import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  actionPlanApprovalInProgress,
  actionPlanApprovalTokenMismatch,
  actionPlanAssessmentMismatch,
  actionPlanInvalidStatus,
  actionPlanJiraKeyConflict,
  actionPlanNotFound,
  assessmentNotFound,
} from "../errors/index.ts";
import {
  createActionPlanEvent,
} from "../events/index.ts";
import {
  ActionPlanRepository,
  AssessmentRepository,
  toActionPlan,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type {
  ActionPlanStatus,
  PagedResult,
} from "../types/index.ts";
import { paged } from "../types/index.ts";

const PLAN_TRANSITIONS: Record<
  ActionPlanStatus,
  ActionPlanStatus[]
> = {
  open: ["in_progress", "waiting", "done", "cancelled"],
  in_progress: ["waiting", "done", "cancelled"],
  // Waiting plans are parked until the fixture gets a new date;
  // they can still be picked up, completed or cancelled.
  waiting: ["open", "in_progress", "done", "cancelled"],
  done: [],
  cancelled: [],
};

export function canTransitionActionPlan(
  from: string,
  to: string,
): boolean {
  return (
    PLAN_TRANSITIONS[from as ActionPlanStatus]?.includes(
      to as ActionPlanStatus,
    ) ?? false
  );
}

export interface ActionPlanListQuery {
  assessmentId?: string;
  status?: string;
  ownerId?: string;
  sourceModule?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateActionPlanInput {
  assessmentId: string;
  title: string;
  ownerId?: string;
  departmentKey?: string;
  dueOn?: string;
  jiraIssueKey?: string;
}

export class ActionPlanService {
  private readonly plans: ActionPlanRepository;
  private readonly assessments: AssessmentRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.plans = new ActionPlanRepository(db);
    this.assessments = new AssessmentRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  async list(
    clubId: string,
    query: ActionPlanListQuery,
  ): Promise<PagedResult<ReturnType<typeof toActionPlan>>> {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.plans.list(clubId, {
      assessmentId: query.assessmentId,
      status: query.status,
      ownerId: query.ownerId,
      sourceModule: query.sourceModule,
      page,
      limit,
    });
    return paged(rows.map(toActionPlan), total, page, limit);
  }

  async get(clubId: string, actionPlanId: string) {
    const row = await this.plans.findById(clubId, actionPlanId);
    if (!row) {
      throw actionPlanNotFound(actionPlanId);
    }
    return toActionPlan(row);
  }

  private async assertAssessment(
    clubId: string,
    assessmentId: string,
  ) {
    const assessment = await this.assessments.findById(
      clubId,
      assessmentId,
    );
    if (!assessment) {
      throw assessmentNotFound(assessmentId);
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateActionPlanInput,
  ) {
    await this.assertAssessment(clubId, input.assessmentId);

    const plan = await this.plans.create({
      clubId,
      assessmentId: input.assessmentId,
      title: input.title,
      ownerId: input.ownerId,
      departmentKey: input.departmentKey,
      dueOn: input.dueOn,
    });

    await this.outbox.append(
      createActionPlanEvent(
        "created",
        {
          actionPlanId: plan.id,
          assessmentId: plan.assessment_id,
          title: plan.title,
          dueOn: plan.due_on
            ? String(plan.due_on).slice(0, 10)
            : undefined,
        },
        {
          clubId,
          aggregateType: "action_plan",
          aggregateId: plan.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toActionPlan(plan);
  }

  /**
   * How long a Jira-approval reservation stays valid. Long
   * enough for a user to pick a project/issue type and create
   * the issue; short enough that an abandoned approval does not
   * block the plan forever.
   */
  static readonly APPROVAL_LOCK_TTL_MS = 10 * 60 * 1000;

  private approvalLockFresh(row: {
    jira_approval_started_at?: string | Date | null;
    jira_approval_actor_id?: string | null;
  }): boolean {
    if (!row.jira_approval_started_at) return false;
    const started = new Date(row.jira_approval_started_at).getTime();
    if (Number.isNaN(started)) return false;
    return Date.now() - started < ActionPlanService.APPROVAL_LOCK_TTL_MS;
  }

  /**
   * Reserve the right to create the Jira issue for this plan.
   * Only ONE reservation may exist at a time: a fresh lock held
   * by anyone - including the same actor in another session -
   * rejects the request. A genuine retry presents the
   * `resumeToken` it received earlier (same actor only) and gets
   * that same token back. A plan that already has a
   * jira_issue_key returns it immediately - the caller should
   * treat the plan as already linked. Completed or cancelled
   * plans cannot start an approval at all.
   */
  async beginJiraApproval(
    clubId: string,
    actorId: string | undefined,
    actionPlanId: string,
    resumeToken?: string,
  ) {
    const actor = actorId ?? "unknown";
    const current = await this.plans.findById(clubId, actionPlanId);
    if (!current) {
      throw actionPlanNotFound(actionPlanId);
    }
    if (current.jira_issue_key) {
      return {
        actionPlanId,
        jiraIssueKey: current.jira_issue_key,
        token: null,
        alreadyLinked: true,
      };
    }
    if (current.status === "done" || current.status === "cancelled") {
      throw actionPlanInvalidStatus(current.status, "jira-approval");
    }

    // A fresh reservation exists. The only way through is a
    // retry presenting the SAME token held by the SAME actor;
    // every other caller - including the lock holder's second
    // session - is rejected until the lock goes stale.
    if (this.approvalLockFresh(current)) {
      if (
        resumeToken &&
        current.jira_approval_token === resumeToken &&
        current.jira_approval_actor_id === actor
      ) {
        return {
          actionPlanId,
          jiraIssueKey: null,
          token: resumeToken,
          alreadyLinked: false,
        };
      }
      throw actionPlanApprovalInProgress({
        actionPlanId,
        actorId: current.jira_approval_actor_id ?? undefined,
      });
    }

    const token = randomUUID();
    const locked = await this.plans.acquireApprovalLock({
      clubId,
      actionPlanId,
      actorId: actor,
      token,
      resumeToken,
    });
    if (!locked) {
      const again = await this.plans.findById(clubId, actionPlanId);
      if (again?.jira_issue_key) {
        return {
          actionPlanId,
          jiraIssueKey: again.jira_issue_key,
          token: null,
          alreadyLinked: true,
        };
      }
      throw actionPlanApprovalInProgress({ actionPlanId, actorId: actor });
    }

    return {
      actionPlanId,
      jiraIssueKey: null,
      token,
      alreadyLinked: false,
    };
  }

  /**
   * Release a Jira-approval reservation (e.g. the Jira issue
   * creation failed and the approver abandons the flow). Only
   * the token holder may release.
   */
  async releaseJiraApproval(
    clubId: string,
    actionPlanId: string,
    token: string,
  ) {
    const current = await this.plans.findById(clubId, actionPlanId);
    if (!current) {
      throw actionPlanNotFound(actionPlanId);
    }
    if (current.jira_issue_key) {
      return toActionPlan(current);
    }
    if (current.jira_approval_token && current.jira_approval_token !== token) {
      throw actionPlanApprovalTokenMismatch({ actionPlanId });
    }
    const updated = await this.plans.update(clubId, actionPlanId, {
      clearApprovalLock: true,
    });
    if (!updated) {
      throw actionPlanNotFound(actionPlanId);
    }
    return toActionPlan(updated);
  }

  /**
   * Reject (cancel) a proposed plan. Atomic against a concurrent
   * Jira approval: see ActionPlanRepository.cancelIfNoLiveApproval.
   * Idempotent for already-cancelled plans; plans that already have a
   * Jira issue or are done cannot be rejected here.
   */
  async reject(
    clubId: string,
    actorId: string | undefined,
    actionPlanId: string,
  ) {
    const current = await this.plans.findById(clubId, actionPlanId);
    if (!current) throw actionPlanNotFound(actionPlanId);
    if (current.status === "cancelled") return toActionPlan(current);
    if (current.status === "done" || current.jira_issue_key) {
      throw actionPlanInvalidStatus(current.status, "cancelled");
    }
    // Fast path; the atomic UPDATE below is what closes the race.
    if (this.approvalLockFresh(current)) {
      throw actionPlanApprovalInProgress({
        actionPlanId,
        actorId: current.jira_approval_actor_id ?? undefined,
      });
    }

    const updated = await this.plans.cancelIfNoLiveApproval(
      clubId,
      actionPlanId,
    );
    if (!updated) {
      // Lost the race (or the pre-check above was stale): report why.
      const again = await this.plans.findById(clubId, actionPlanId);
      if (!again) throw actionPlanNotFound(actionPlanId);
      if (again.status === "cancelled") return toActionPlan(again);
      if (this.approvalLockFresh(again)) {
        throw actionPlanApprovalInProgress({
          actionPlanId,
          actorId: again.jira_approval_actor_id ?? undefined,
        });
      }
      throw actionPlanInvalidStatus(again.status, "cancelled");
    }

    await this.outbox.append(
      createActionPlanEvent(
        "cancelled",
        {
          actionPlanId: updated.id,
          assessmentId: updated.assessment_id,
          title: updated.title,
          status: updated.status,
        },
        {
          clubId,
          aggregateType: "action_plan",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );
    return toActionPlan(updated);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    actionPlanId: string,
    input: Partial<CreateActionPlanInput> & {
      status?: ActionPlanStatus;
      jiraApprovalToken?: string;
    },
  ): Promise<ReturnType<typeof toActionPlan>> {
    const current = await this.plans.findById(clubId, actionPlanId);
    if (!current) {
      throw actionPlanNotFound(actionPlanId);
    }

    // A Jira issue link is authoritative once written: re-linking
    // to a different key would silently orphan the first issue, so
    // only re-submitting the SAME key (idempotent retry) is allowed.
    if (
      input.jiraIssueKey !== undefined &&
      current.jira_issue_key &&
      input.jiraIssueKey !== current.jira_issue_key
    ) {
      throw actionPlanJiraKeyConflict({
        actionPlanId,
        existingKey: current.jira_issue_key,
        requestedKey: input.jiraIssueKey,
      });
    }

    // A FIRST-TIME Jira link always requires the reservation
    // token: without it any caller could persist a key for an
    // issue they never created through the approval flow. Once a
    // key exists, re-submitting the same key stays idempotent.
    if (
      input.jiraIssueKey !== undefined &&
      !current.jira_issue_key &&
      (current.status === "done" || current.status === "cancelled" ||
        !current.jira_approval_token ||
        input.jiraApprovalToken !== current.jira_approval_token)
    ) {
      if (current.status === "done" || current.status === "cancelled") {
        throw actionPlanInvalidStatus(current.status, "jira-link");
      }
      throw actionPlanApprovalTokenMismatch({ actionPlanId });
    }

    // Cancellation always goes through the atomic reject path so a
    // PATCH {status:"cancelled"} cannot race a Jira approval either.
    if (input.status === "cancelled" && current.status !== "cancelled") {
      const { status: _omit, ...rest } = input;
      const rejected = await this.reject(clubId, actorId, actionPlanId);
      return Object.keys(rest).length
        ? this.update(clubId, actorId, actionPlanId, rest)
        : rejected;
    }

    if (
      input.assessmentId !== undefined &&
      input.assessmentId !== current.assessment_id
    ) {
      await this.assertAssessment(clubId, input.assessmentId);
      throw actionPlanAssessmentMismatch({
        actionPlanId,
        assessmentId: input.assessmentId,
      });
    }

    if (
      input.status !== undefined &&
      input.status !== current.status &&
      !canTransitionActionPlan(current.status, input.status)
    ) {
      throw actionPlanInvalidStatus(
        current.status,
        input.status,
      );
    }

    // A live Jira-approval reservation means another approver is
    // mid-flight creating the issue. Cancelling or completing the
    // plan now would let Jira produce an issue the backend then
    // refuses to link (first-time links require the token). The
    // reservation must be released - or go stale - first. Plans
    // that already carry a jira_issue_key have no live lock
    // (persisting the key clears it), so they are unaffected.
    if (
      input.status !== undefined &&
      input.status !== current.status &&
      (input.status === "cancelled" || input.status === "done") &&
      this.approvalLockFresh(current)
    ) {
      throw actionPlanApprovalInProgress({
        actionPlanId,
        actorId: current.jira_approval_actor_id ?? undefined,
      });
    }

    const updated = await this.plans.update(clubId, actionPlanId, {
      title: input.title,
      ownerId: input.ownerId,
      departmentKey: input.departmentKey,
      dueOn: input.dueOn,
      jiraIssueKey: input.jiraIssueKey,
      status: input.status,
    });

    if (!updated) {
      throw actionPlanNotFound(actionPlanId);
    }

    const key =
      input.status === "done"
        ? ("completed" as const)
        : input.status === "cancelled"
          ? ("cancelled" as const)
          : input.status !== undefined &&
              input.status !== current.status
            ? ("statusChanged" as const)
            : ("updated" as const);

    await this.outbox.append(
      createActionPlanEvent(
        key,
        {
          actionPlanId: updated.id,
          assessmentId: updated.assessment_id,
          title: updated.title,
          status: updated.status,
        },
        {
          clubId,
          aggregateType: "action_plan",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toActionPlan(updated);
  }
}

export async function getActionPlanService(): Promise<ActionPlanService> {
  return new ActionPlanService(await getDatabaseClient());
}
