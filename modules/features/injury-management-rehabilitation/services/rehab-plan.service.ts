import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RehabPlanRepository,
  toRehabPlan,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invalidInput,
  rehabPlanInjuryNotFound,
  rehabPlanInvalidTransition,
  rehabPlanNotFound
} from "../errors/index.ts";
import { createRehabPlanEvent } from "../events/index.ts";
import {
  PLAN_STATUSES,
  PLAN_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

export interface RehabPlanListQuery {
  status?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRehabPlanInput {
  injuryId: string;
  title: string;
  ownerId?: string | null;
}

export interface UpdateRehabPlanInput {
  injuryId?: string | null;
  title?: string | null;
  ownerId?: string | null;
  status?: string | null;
}

export class RehabPlanService {
  private readonly rehabPlans: RehabPlanRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.rehabPlans = new RehabPlanRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: RehabPlanListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PLAN_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown rehabPlan status: ${query.status}`);
    }
    const { rows, total } = await this.rehabPlans.list(clubId, {
      status: query.status, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toRehabPlan), total, page, limit);
  }

  async get(clubId: string, rehabPlanId: string) {
    const row = await this.rehabPlans.findById(clubId, rehabPlanId);
    if (!row) {
      throw rehabPlanNotFound(rehabPlanId);
    }
    return toRehabPlan(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRehabPlanInput,
    correlationId?: string,
  ) {
    const injury = await this.injuries.findById(clubId, input.injuryId);
    if (!injury) {
      throw rehabPlanInjuryNotFound(input.injuryId);
    }
    const rehabPlan = await this.rehabPlans.create({
      clubId,
      injuryId: input.injuryId,
      title: input.title,
      ownerId: input.ownerId
    });

    await new EventOutboxWriter(this.db).append(
      createRehabPlanEvent(
        "created",
        toRehabPlan(rehabPlan),
        domainEventMeta(clubId, actorId, "rehabPlan", rehabPlan.id, correlationId),
      ),
    );
    return toRehabPlan(rehabPlan);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    rehabPlanId: string,
    fields: UpdateRehabPlanInput,
  ) {
    const existing = await this.rehabPlans.findById(clubId, rehabPlanId);
    if (!existing) {
      throw rehabPlanNotFound(rehabPlanId);
    }

    const currentTransitions = PLAN_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw rehabPlanInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!PLAN_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown rehabPlan status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = PLAN_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw rehabPlanInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const updated = await this.rehabPlans.update(clubId, rehabPlanId, {
      injuryId: fields.injuryId,
      title: fields.title,
      ownerId: fields.ownerId,
      status: fields.status
    });
    if (!updated) {
      throw rehabPlanNotFound(rehabPlanId);
    }

    const meta = domainEventMeta(clubId, actorId, "rehabPlan", rehabPlanId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "active" && existing.status !== "active") {
      await outbox.append(
        createRehabPlanEvent("activated", toRehabPlan(updated), meta),
      );
      return toRehabPlan(updated);
    }
    if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createRehabPlanEvent("completed", toRehabPlan(updated), meta),
      );
      return toRehabPlan(updated);
    }
    await outbox.append(
      createRehabPlanEvent(
        "updated",
        { rehabPlanId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toRehabPlan(updated);
  }

}

export async function getRehabPlanService(): Promise<RehabPlanService> {
  return new RehabPlanService(await getDatabaseClient());
}
