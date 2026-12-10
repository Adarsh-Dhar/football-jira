import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  workflowTemplateInvalidStatus,
  workflowTemplateInvalidSteps,
  workflowTemplateNotFound,
} from "../errors/index.ts";
import { createWorkflowTemplateEvent } from "../events/index.ts";
import {
  WorkflowTemplateRepository,
  toWorkflowTemplate,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { orderedSteps } from "../utils/index.ts";
import type {
  PagedResult,
  WorkflowStep,
  WorkflowTemplateStatus,
} from "../types/index.ts";
import { paged } from "../types/index.ts";

const TEMPLATE_TRANSITIONS: Record<
  WorkflowTemplateStatus,
  WorkflowTemplateStatus[]
> = {
  draft: ["active", "retired"],
  active: ["draft", "retired"],
  retired: [],
};

export function canTransitionWorkflowTemplate(
  from: string,
  to: string,
): boolean {
  return (
    TEMPLATE_TRANSITIONS[from as WorkflowTemplateStatus]?.includes(
      to as WorkflowTemplateStatus,
    ) ?? false
  );
}

/**
 * Validate a template's steps payload. Steps must be an array
 * of objects with a non-empty `key` and `title`.
 */
export function validateWorkflowSteps(
  steps: unknown,
): WorkflowStep[] {
  if (steps === undefined || steps === null) {
    return [];
  }
  if (!Array.isArray(steps)) {
    throw workflowTemplateInvalidSteps({
      reason: "steps must be an array",
    });
  }
  for (const step of steps) {
    if (
      !step ||
      typeof step !== "object" ||
      typeof (step as WorkflowStep).key !== "string" ||
      !(step as WorkflowStep).key.trim() ||
      typeof (step as WorkflowStep).title !== "string" ||
      !(step as WorkflowStep).title.trim()
    ) {
      throw workflowTemplateInvalidSteps({
        reason: "each step requires key and title",
        step,
      });
    }
  }
  return orderedSteps(steps as WorkflowStep[]);
}

export interface WorkflowTemplateListQuery {
  status?: string;
  triggerEvent?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateWorkflowTemplateInput {
  name: string;
  triggerEvent?: string;
  steps?: WorkflowStep[];
}

export class WorkflowTemplateService {
  private readonly templates: WorkflowTemplateRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.templates = new WorkflowTemplateRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  async list(
    clubId: string,
    query: WorkflowTemplateListQuery,
  ): Promise<PagedResult<ReturnType<typeof toWorkflowTemplate>>> {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.templates.list(clubId, {
      status: query.status,
      triggerEvent: query.triggerEvent,
      page,
      limit,
    });
    return paged(rows.map(toWorkflowTemplate), total, page, limit);
  }

  async get(clubId: string, templateId: string) {
    const row = await this.templates.findById(clubId, templateId);
    if (!row) {
      throw workflowTemplateNotFound(templateId);
    }
    return toWorkflowTemplate(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWorkflowTemplateInput,
  ) {
    const steps = validateWorkflowSteps(input.steps);

    const template = await this.templates.create({
      clubId,
      name: input.name,
      triggerEvent: input.triggerEvent,
      steps,
    });

    await this.outbox.append(
      createWorkflowTemplateEvent(
        "created",
        {
          templateId: template.id,
          name: template.name,
          triggerEvent: template.trigger_event ?? undefined,
          stepCount: steps.length,
        },
        {
          clubId,
          aggregateType: "workflow_template",
          aggregateId: template.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toWorkflowTemplate(template);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    templateId: string,
    input: Partial<CreateWorkflowTemplateInput> & {
      status?: WorkflowTemplateStatus;
    },
  ) {
    const current = await this.templates.findById(
      clubId,
      templateId,
    );
    if (!current) {
      throw workflowTemplateNotFound(templateId);
    }

    if (
      input.status !== undefined &&
      input.status !== current.status &&
      !canTransitionWorkflowTemplate(current.status, input.status)
    ) {
      throw workflowTemplateInvalidStatus(
        current.status,
        input.status,
      );
    }

    const steps =
      input.steps !== undefined
        ? validateWorkflowSteps(input.steps)
        : undefined;

    const updated = await this.templates.update(
      clubId,
      templateId,
      {
        name: input.name,
        triggerEvent: input.triggerEvent,
        steps,
        status: input.status,
      },
    );

    if (!updated) {
      throw workflowTemplateNotFound(templateId);
    }

    const key =
      input.status === "active" && current.status !== "active"
        ? ("activated" as const)
        : input.status === "retired" &&
            current.status !== "retired"
          ? ("retired" as const)
          : ("updated" as const);

    await this.outbox.append(
      createWorkflowTemplateEvent(
        key,
        {
          templateId: updated.id,
          name: updated.name,
          triggerEvent: updated.trigger_event ?? undefined,
          status: updated.status,
        },
        {
          clubId,
          aggregateType: "workflow_template",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toWorkflowTemplate(updated);
  }
}

export async function getWorkflowTemplateService(): Promise<WorkflowTemplateService> {
  return new WorkflowTemplateService(await getDatabaseClient());
}
