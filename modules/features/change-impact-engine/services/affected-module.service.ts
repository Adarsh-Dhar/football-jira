import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  affectedModuleAssessmentMismatch,
  affectedModuleInvalidStatus,
  affectedModuleNotFound,
  assessmentNotFound,
} from "../errors/index.ts";
import {
  createAffectedModuleEvent,
} from "../events/index.ts";
import {
  AffectedModuleRepository,
  AssessmentRepository,
  toAffectedModule,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type {
  AffectedModuleStatus,
  PagedResult,
} from "../types/index.ts";
import { paged } from "../types/index.ts";

const MODULE_TRANSITIONS: Record<
  AffectedModuleStatus,
  AffectedModuleStatus[]
> = {
  pending: ["acknowledged", "resolved"],
  acknowledged: ["resolved"],
  resolved: [],
};

export function canTransitionAffectedModule(
  from: string,
  to: string,
): boolean {
  return (
    MODULE_TRANSITIONS[from as AffectedModuleStatus]?.includes(
      to as AffectedModuleStatus,
    ) ?? false
  );
}

export interface AffectedModuleListQuery {
  assessmentId?: string;
  moduleKey?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAffectedModuleInput {
  assessmentId: string;
  moduleKey: string;
  impactDescription?: string;
  requiredAction?: string;
}

export class AffectedModuleService {
  private readonly modules: AffectedModuleRepository;
  private readonly assessments: AssessmentRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.modules = new AffectedModuleRepository(db);
    this.assessments = new AssessmentRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  async list(
    clubId: string,
    query: AffectedModuleListQuery,
  ): Promise<PagedResult<ReturnType<typeof toAffectedModule>>> {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.modules.list(clubId, {
      assessmentId: query.assessmentId,
      moduleKey: query.moduleKey,
      status: query.status,
      page,
      limit,
    });
    return paged(rows.map(toAffectedModule), total, page, limit);
  }

  async get(clubId: string, moduleId: string) {
    const row = await this.modules.findById(clubId, moduleId);
    if (!row) {
      throw affectedModuleNotFound(moduleId);
    }
    return toAffectedModule(row);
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
    input: CreateAffectedModuleInput,
  ) {
    await this.assertAssessment(clubId, input.assessmentId);

    const module = await this.modules.create({
      clubId,
      assessmentId: input.assessmentId,
      moduleKey: input.moduleKey,
      impactDescription: input.impactDescription,
      requiredAction: input.requiredAction,
    });

    await this.outbox.append(
      createAffectedModuleEvent(
        "created",
        {
          moduleId: module.id,
          assessmentId: module.assessment_id,
          moduleKey: module.module_key,
        },
        {
          clubId,
          aggregateType: "affected_module",
          aggregateId: module.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toAffectedModule(module);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    moduleId: string,
    input: Partial<CreateAffectedModuleInput> & {
      status?: AffectedModuleStatus;
    },
  ) {
    const current = await this.modules.findById(clubId, moduleId);
    if (!current) {
      throw affectedModuleNotFound(moduleId);
    }

    if (
      input.assessmentId !== undefined &&
      input.assessmentId !== current.assessment_id
    ) {
      throw affectedModuleAssessmentMismatch({
        moduleId,
        assessmentId: input.assessmentId,
      });
    }

    if (
      input.status !== undefined &&
      input.status !== current.status &&
      !canTransitionAffectedModule(current.status, input.status)
    ) {
      throw affectedModuleInvalidStatus(
        current.status,
        input.status,
      );
    }

    const updated = await this.modules.update(clubId, moduleId, {
      moduleKey: input.moduleKey,
      impactDescription: input.impactDescription,
      requiredAction: input.requiredAction,
      status: input.status,
    });

    if (!updated) {
      throw affectedModuleNotFound(moduleId);
    }

    const key =
      input.status === "resolved"
        ? ("resolved" as const)
        : input.status === "acknowledged"
          ? ("acknowledged" as const)
          : ("updated" as const);

    await this.outbox.append(
      createAffectedModuleEvent(
        key,
        {
          moduleId: updated.id,
          assessmentId: updated.assessment_id,
          moduleKey: updated.module_key,
          status: updated.status,
        },
        {
          clubId,
          aggregateType: "affected_module",
          aggregateId: updated.id,
          correlationId: randomUUID(),
          actorId,
        },
      ),
    );

    return toAffectedModule(updated);
  }
}

export async function getAffectedModuleService(): Promise<AffectedModuleService> {
  return new AffectedModuleService(await getDatabaseClient());
}
