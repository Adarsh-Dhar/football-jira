import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  assessmentEventMismatch,
  assessmentInvalidStatus,
  assessmentNotFound,
  changeEventNotFound,
} from "../errors/index.ts";
import {
  createAssessmentEvent,
  createChangeEvent,
} from "../events/index.ts";
import {
  AssessmentRepository,
  ChangeEventRepository,
  toAssessment,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type {
  AssessmentStatus,
  PagedResult,
} from "../types/index.ts";
import { paged } from "../types/index.ts";

const ASSESSMENT_TRANSITIONS: Record<
  AssessmentStatus,
  AssessmentStatus[]
> = {
  draft: ["complete"],
  complete: [],
};

export function canTransitionAssessment(
  from: string,
  to: string,
): boolean {
  return (
    ASSESSMENT_TRANSITIONS[from as AssessmentStatus]?.includes(
      to as AssessmentStatus,
    ) ?? false
  );
}

export interface AssessmentListQuery {
  changeEventId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAssessmentInput {
  changeEventId: string;
  summary?: string;
  severity?: string;
}

export class ImpactAssessmentService {
  private readonly assessments: AssessmentRepository;
  private readonly changeEvents: ChangeEventRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.assessments = new AssessmentRepository(db);
    this.changeEvents = new ChangeEventRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  async list(
    clubId: string,
    query: AssessmentListQuery,
  ): Promise<PagedResult<ReturnType<typeof toAssessment>>> {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.assessments.list(clubId, {
      changeEventId: query.changeEventId,
      status: query.status,
      page,
      limit,
    });
    return paged(rows.map(toAssessment), total, page, limit);
  }

  async get(clubId: string, assessmentId: string) {
    const row = await this.assessments.findById(
      clubId,
      assessmentId,
    );
    if (!row) {
      throw assessmentNotFound(assessmentId);
    }
    return toAssessment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAssessmentInput,
  ) {
    const event = await this.changeEvents.findById(
      clubId,
      input.changeEventId,
    );
    if (!event) {
      throw changeEventNotFound(input.changeEventId);
    }

    const assessment = await this.assessments.create({
      clubId,
      changeEventId: input.changeEventId,
      summary: input.summary,
      severity: input.severity,
    });

    await this.outbox.append(
      createAssessmentEvent(
        "created",
        {
          assessmentId: assessment.id,
          changeEventId: assessment.change_event_id,
          severity: assessment.severity ?? undefined,
        },
        {
          clubId,
          aggregateType: "assessment",
          aggregateId: assessment.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toAssessment(assessment);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    assessmentId: string,
    input: Partial<CreateAssessmentInput> & {
      status?: AssessmentStatus;
    },
  ) {
    const current = await this.assessments.findById(
      clubId,
      assessmentId,
    );
    if (!current) {
      throw assessmentNotFound(assessmentId);
    }

    if (
      input.status !== undefined &&
      input.status !== current.status &&
      !canTransitionAssessment(current.status, input.status)
    ) {
      throw assessmentInvalidStatus(
        current.status,
        input.status,
      );
    }

    if (input.changeEventId !== undefined) {
      const event = await this.changeEvents.findById(
        clubId,
        input.changeEventId,
      );
      if (!event) {
        throw changeEventNotFound(input.changeEventId);
      }
      if (event.id !== current.change_event_id) {
        throw assessmentEventMismatch({
          assessmentId,
          changeEventId: input.changeEventId,
        });
      }
    }

    const updated = await this.assessments.update(
      clubId,
      assessmentId,
      {
        summary: input.summary,
        severity: input.severity,
        status: input.status,
      },
    );

    if (!updated) {
      throw assessmentNotFound(assessmentId);
    }

    if (input.status === "complete") {
      // Completing an assessment analyses the source event,
      // but never moves it backwards.
      const sourceEvent = await this.changeEvents.findById(
        clubId,
        updated.change_event_id,
      );
      if (sourceEvent?.status === "detected") {
        await this.changeEvents.update(
          clubId,
          updated.change_event_id,
          { status: "analysed" },
        );
        await this.outbox.append(
          createChangeEvent(
            "analysed",
            { changeEventId: updated.change_event_id },
            {
              clubId,
              aggregateType: "change_event",
              aggregateId: updated.change_event_id,
              correlationId: randomUUID(),
              actorId,
            },
          ),
        );
      }
      await this.outbox.append(
        createAssessmentEvent(
          "completed",
          {
            assessmentId: updated.id,
            changeEventId: updated.change_event_id,
          },
          {
            clubId,
            aggregateType: "assessment",
            aggregateId: updated.id,
            correlationId: randomUUID(),
            actorId,
          },
        ),
      );
    } else {
      await this.outbox.append(
        createAssessmentEvent(
          "updated",
          {
            assessmentId: updated.id,
            changeEventId: updated.change_event_id,
          },
          {
            clubId,
            aggregateType: "assessment",
            aggregateId: updated.id,
            correlationId: randomUUID(),
            actorId,
          },
        ),
      );
    }

    return toAssessment(updated);
  }
}

export async function getImpactAssessmentService(): Promise<ImpactAssessmentService> {
  return new ImpactAssessmentService(await getDatabaseClient());
}
