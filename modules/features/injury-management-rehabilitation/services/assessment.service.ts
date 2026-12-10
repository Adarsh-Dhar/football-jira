import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AssessmentRepository,
  toAssessment,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  assessmentInjuryNotFound,
  assessmentInvalidTransition,
  assessmentNotFound,
  invalidInput
} from "../errors/index.ts";
import { createAssessmentEvent } from "../events/index.ts";
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

export interface AssessmentListQuery {
  status?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAssessmentInput {
  injuryId: string;
  scheduledAt: string;
  clinicianId?: string | null;
}

export interface UpdateAssessmentInput {
  injuryId?: string | null;
  scheduledAt?: string | null;
  clinicianId?: string | null;
  status?: string | null;
}

export class AssessmentService {
  private readonly assessments: AssessmentRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.assessments = new AssessmentRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: AssessmentListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ASSESSMENT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown assessment status: ${query.status}`);
    }
    const { rows, total } = await this.assessments.list(clubId, {
      status: query.status, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toAssessment), total, page, limit);
  }

  async get(clubId: string, assessmentId: string) {
    const row = await this.assessments.findById(clubId, assessmentId);
    if (!row) {
      throw assessmentNotFound(assessmentId);
    }
    return toAssessment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAssessmentInput,
    correlationId?: string,
  ) {
    const injury = await this.injuries.findById(clubId, input.injuryId);
    if (!injury) {
      throw assessmentInjuryNotFound(input.injuryId);
    }
    const assessment = await this.assessments.create({
      clubId,
      injuryId: input.injuryId,
      scheduledAt: input.scheduledAt,
      clinicianId: input.clinicianId
    });

    await new EventOutboxWriter(this.db).append(
      createAssessmentEvent(
        "created",
        toAssessment(assessment),
        domainEventMeta(clubId, actorId, "assessment", assessment.id, correlationId),
      ),
    );
    return toAssessment(assessment);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    assessmentId: string,
    fields: UpdateAssessmentInput,
  ) {
    const existing = await this.assessments.findById(clubId, assessmentId);
    if (!existing) {
      throw assessmentNotFound(assessmentId);
    }

    const currentTransitions = ASSESSMENT_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw assessmentInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!ASSESSMENT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown assessment status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = ASSESSMENT_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw assessmentInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const updated = await this.assessments.update(clubId, assessmentId, {
      injuryId: fields.injuryId,
      scheduledAt: fields.scheduledAt,
      clinicianId: fields.clinicianId,
      status: fields.status
    });
    if (!updated) {
      throw assessmentNotFound(assessmentId);
    }

    const meta = domainEventMeta(clubId, actorId, "assessment", assessmentId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createAssessmentEvent("completed", toAssessment(updated), meta),
      );
      return toAssessment(updated);
    }
    if (fields.status === "cancelled" && existing.status !== "cancelled") {
      await outbox.append(
        createAssessmentEvent("cancelled", toAssessment(updated), meta),
      );
      return toAssessment(updated);
    }
    await outbox.append(
      createAssessmentEvent(
        "updated",
        { assessmentId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toAssessment(updated);
  }

}

export async function getAssessmentService(): Promise<AssessmentService> {
  return new AssessmentService(await getDatabaseClient());
}
