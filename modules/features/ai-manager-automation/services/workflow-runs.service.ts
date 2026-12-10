import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  WorkflowRunsRepository,
  toWorkflowRuns,
} from "../repositories/workflow-runs.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  workflowRunsNotFound,
  workflowRunsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createWorkflowRunsEvent, workflowRunsEventNames } from "../events/index.ts";
import {
  WORKFLOW_RUNS_STATUSES,
  WORKFLOW_RUNS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface WorkflowRunsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateWorkflowRunsInput {
  title: string;
  ruleId?: string;
  subjectId?: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface UpdateWorkflowRunsInput {
  title?: string;
  ruleId?: string;
  subjectId?: string;
  startedAt?: string;
  finishedAt?: string;
  status?: string;
}


export class WorkflowRunsService {
  private readonly repo: WorkflowRunsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new WorkflowRunsRepository(db);
  }

  async list(clubId: string, query: WorkflowRunsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !WORKFLOW_RUNS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown workflow-runs status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toWorkflowRuns), total, page, limit);
  }

  async get(clubId: string, workflow_runsId: string) {
    const row = await this.repo.findById(clubId, workflow_runsId);
    if (!row) {
      throw workflowRunsNotFound(workflow_runsId);
    }
    return toWorkflowRuns(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWorkflowRunsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new WorkflowRunsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        ruleId: input.ruleId,
        subjectId: input.subjectId,
        startedAt: input.startedAt,
        finishedAt: input.finishedAt,
      });

      await outbox.append(
        createWorkflowRunsEvent(
          "created",
          toWorkflowRuns(row),
          domainEventMeta(clubId, actorId, "workflow_runs", row.id, correlationId),
        ),
      );
      return row;
    });

    return toWorkflowRuns(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    workflow_runsId: string,
    fields: UpdateWorkflowRunsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, workflow_runsId);
    if (!existing) {
      throw workflowRunsNotFound(workflow_runsId);
    }

    if (fields.status !== undefined) {
      if (!WORKFLOW_RUNS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown workflow-runs status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          WORKFLOW_RUNS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw workflowRunsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new WorkflowRunsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, workflow_runsId, {
        title: fields.title,
        ruleId: fields.ruleId,
        subjectId: fields.subjectId,
        startedAt: fields.startedAt,
        finishedAt: fields.finishedAt,
        status: fields.status,
      });
      if (!row) {
        throw workflowRunsNotFound(workflow_runsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "workflow_runs",
        workflow_runsId,
        correlationId,
      );
      const mapped = toWorkflowRuns(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createWorkflowRunsEvent(
            fields.status as keyof typeof workflowRunsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createWorkflowRunsEvent(
          "updated",
          { workflow_runsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toWorkflowRuns(updated);
  }

}

export async function getWorkflowRunsService(): Promise<WorkflowRunsService> {
  return new WorkflowRunsService(await getDatabaseClient());
}
