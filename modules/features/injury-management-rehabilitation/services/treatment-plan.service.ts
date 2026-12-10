import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TreatmentPlanRepository,
  toTreatmentPlan,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invalidInput,
  treatmentPlanInjuryNotFound,
  treatmentPlanInvalidTransition,
  treatmentPlanNotFound
} from "../errors/index.ts";
import { createTreatmentPlanEvent } from "../events/index.ts";
import {
  PLAN_STATUSES,
  PLAN_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

export interface TreatmentPlanListQuery {
  status?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTreatmentPlanInput {
  injuryId: string;
  planRef?: string | null;
  ownerId?: string | null;
}

export interface UpdateTreatmentPlanInput {
  injuryId?: string | null;
  planRef?: string | null;
  ownerId?: string | null;
  status?: string | null;
}

export class TreatmentPlanService {
  private readonly treatmentPlans: TreatmentPlanRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.treatmentPlans = new TreatmentPlanRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: TreatmentPlanListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PLAN_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown treatmentPlan status: ${query.status}`);
    }
    const { rows, total } = await this.treatmentPlans.list(clubId, {
      status: query.status, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toTreatmentPlan), total, page, limit);
  }

  async get(clubId: string, treatmentPlanId: string) {
    const row = await this.treatmentPlans.findById(clubId, treatmentPlanId);
    if (!row) {
      throw treatmentPlanNotFound(treatmentPlanId);
    }
    return toTreatmentPlan(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTreatmentPlanInput,
    correlationId?: string,
  ) {
    const injury = await this.injuries.findById(clubId, input.injuryId);
    if (!injury) {
      throw treatmentPlanInjuryNotFound(input.injuryId);
    }
    const treatmentPlan = await this.treatmentPlans.create({
      clubId,
      injuryId: input.injuryId,
      planRef: input.planRef,
      ownerId: input.ownerId
    });

    await new EventOutboxWriter(this.db).append(
      createTreatmentPlanEvent(
        "created",
        toTreatmentPlan(treatmentPlan),
        domainEventMeta(clubId, actorId, "treatmentPlan", treatmentPlan.id, correlationId),
      ),
    );
    return toTreatmentPlan(treatmentPlan);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    treatmentPlanId: string,
    fields: UpdateTreatmentPlanInput,
  ) {
    const existing = await this.treatmentPlans.findById(clubId, treatmentPlanId);
    if (!existing) {
      throw treatmentPlanNotFound(treatmentPlanId);
    }

    const currentTransitions = PLAN_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw treatmentPlanInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!PLAN_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown treatmentPlan status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = PLAN_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw treatmentPlanInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const updated = await this.treatmentPlans.update(clubId, treatmentPlanId, {
      injuryId: fields.injuryId,
      planRef: fields.planRef,
      ownerId: fields.ownerId,
      status: fields.status
    });
    if (!updated) {
      throw treatmentPlanNotFound(treatmentPlanId);
    }

    const meta = domainEventMeta(clubId, actorId, "treatmentPlan", treatmentPlanId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "active" && existing.status !== "active") {
      await outbox.append(
        createTreatmentPlanEvent("activated", toTreatmentPlan(updated), meta),
      );
      return toTreatmentPlan(updated);
    }
    if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createTreatmentPlanEvent("completed", toTreatmentPlan(updated), meta),
      );
      return toTreatmentPlan(updated);
    }
    await outbox.append(
      createTreatmentPlanEvent(
        "updated",
        { treatmentPlanId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toTreatmentPlan(updated);
  }

}

export async function getTreatmentPlanService(): Promise<TreatmentPlanService> {
  return new TreatmentPlanService(await getDatabaseClient());
}
