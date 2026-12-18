import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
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
  open: ["in_progress", "done", "cancelled"],
  in_progress: ["done", "cancelled"],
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

  async update(
    clubId: string,
    actorId: string | undefined,
    actionPlanId: string,
    input: Partial<CreateActionPlanInput> & {
      status?: ActionPlanStatus;
    },
  ) {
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

    const updated = await this.plans.update(clubId, actionPlanId, {
      title: input.title,
      ownerId: input.ownerId,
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
