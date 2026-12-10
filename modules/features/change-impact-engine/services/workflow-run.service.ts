import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  workflowRunInvalidStatus,
  workflowRunNotFound,
  workflowRunTemplateMismatch,
  workflowTemplateInactive,
  workflowTemplateNotFound,
} from "../errors/index.ts";
import { createWorkflowRunEvent } from "../events/index.ts";
import {
  WorkflowRunRepository,
  WorkflowTemplateRepository,
  toWorkflowRun,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type {
  PagedResult,
  WorkflowRunStatus,
} from "../types/index.ts";
import { paged } from "../types/index.ts";

const RUN_TRANSITIONS: Record<
  WorkflowRunStatus,
  WorkflowRunStatus[]
> = {
  running: ["completed", "failed", "cancelled"],
  completed: [],
  failed: [],
  cancelled: [],
};

export function canTransitionWorkflowRun(
  from: string,
  to: string,
): boolean {
  return (
    RUN_TRANSITIONS[from as WorkflowRunStatus]?.includes(
      to as WorkflowRunStatus,
    ) ?? false
  );
}

export interface WorkflowRunListQuery {
  templateId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateWorkflowRunInput {
  templateId: string;
  subjectRef?: string;
  startedAt?: string;
}

export class WorkflowRunService {
  private readonly runs: WorkflowRunRepository;
  private readonly templates: WorkflowTemplateRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.runs = new WorkflowRunRepository(db);
    this.templates = new WorkflowTemplateRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  async list(
    clubId: string,
    query: WorkflowRunListQuery,
  ): Promise<PagedResult<ReturnType<typeof toWorkflowRun>>> {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.runs.list(clubId, {
      templateId: query.templateId,
      status: query.status,
      page,
      limit,
    });
    return paged(rows.map(toWorkflowRun), total, page, limit);
  }

  async get(clubId: string, runId: string) {
    const row = await this.runs.findById(clubId, runId);
    if (!row) {
      throw workflowRunNotFound(runId);
    }
    return toWorkflowRun(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWorkflowRunInput,
  ) {
    const template = await this.templates.findById(
      clubId,
      input.templateId,
    );
    if (!template) {
      throw workflowTemplateNotFound(input.templateId);
    }
    if (template.status !== "active") {
      throw workflowTemplateInactive(input.templateId);
    }

    const run = await this.runs.create({
      clubId,
      templateId: input.templateId,
      subjectRef: input.subjectRef,
      startedAt: input.startedAt ?? new Date().toISOString(),
    });

    await this.outbox.append(
      createWorkflowRunEvent(
        "started",
        {
          runId: run.id,
          templateId: run.template_id,
          subjectRef: run.subject_ref ?? undefined,
        },
        {
          clubId,
          aggregateType: "workflow_run",
          aggregateId: run.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toWorkflowRun(run);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    runId: string,
    input: Partial<CreateWorkflowRunInput> & {
      status?: WorkflowRunStatus;
    },
  ) {
    const current = await this.runs.findById(clubId, runId);
    if (!current) {
      throw workflowRunNotFound(runId);
    }

    if (
      input.templateId !== undefined &&
      input.templateId !== current.template_id
    ) {
      // A run is bound to its template for life.
      throw workflowRunTemplateMismatch({
        runId,
        templateId: input.templateId,
      });
    }

    if (
      input.status !== undefined &&
      input.status !== current.status &&
      !canTransitionWorkflowRun(current.status, input.status)
    ) {
      throw workflowRunInvalidStatus(
        current.status,
        input.status,
      );
    }

    const updated = await this.runs.update(clubId, runId, {
      subjectRef: input.subjectRef,
      startedAt: input.startedAt,
      status: input.status,
    });

    if (!updated) {
      throw workflowRunNotFound(runId);
    }

    const key =
      input.status === "completed"
        ? ("completed" as const)
        : input.status === "failed"
          ? ("failed" as const)
          : input.status === "cancelled"
            ? ("cancelled" as const)
            : ("updated" as const);

    await this.outbox.append(
      createWorkflowRunEvent(
        key,
        {
          runId: updated.id,
          templateId: updated.template_id,
          subjectRef: updated.subject_ref ?? undefined,
          status: updated.status,
        },
        {
          clubId,
          aggregateType: "workflow_run",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toWorkflowRun(updated);
  }
}

export async function getWorkflowRunService(): Promise<WorkflowRunService> {
  return new WorkflowRunService(await getDatabaseClient());
}
