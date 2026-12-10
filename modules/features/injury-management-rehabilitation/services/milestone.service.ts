import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MilestoneRepository,
  toMilestone,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invalidInput,
  milestoneInjuryNotFound,
  milestoneInvalidTransition,
  milestoneNotFound
} from "../errors/index.ts";
import { createMilestoneEvent } from "../events/index.ts";
import {
  MILESTONE_STATUSES,
  MILESTONE_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

export interface MilestoneListQuery {
  status?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMilestoneInput {
  injuryId: string;
  title: string;
  targetOn?: string | null;
}

export interface UpdateMilestoneInput {
  injuryId?: string | null;
  title?: string | null;
  targetOn?: string | null;
  status?: string | null;
}

export class MilestoneService {
  private readonly milestones: MilestoneRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.milestones = new MilestoneRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: MilestoneListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MILESTONE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown milestone status: ${query.status}`);
    }
    const { rows, total } = await this.milestones.list(clubId, {
      status: query.status, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toMilestone), total, page, limit);
  }

  async get(clubId: string, milestoneId: string) {
    const row = await this.milestones.findById(clubId, milestoneId);
    if (!row) {
      throw milestoneNotFound(milestoneId);
    }
    return toMilestone(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMilestoneInput,
    correlationId?: string,
  ) {
    const injury = await this.injuries.findById(clubId, input.injuryId);
    if (!injury) {
      throw milestoneInjuryNotFound(input.injuryId);
    }
    const milestone = await this.milestones.create({
      clubId,
      injuryId: input.injuryId,
      title: input.title,
      targetOn: input.targetOn
    });

    await new EventOutboxWriter(this.db).append(
      createMilestoneEvent(
        "created",
        toMilestone(milestone),
        domainEventMeta(clubId, actorId, "milestone", milestone.id, correlationId),
      ),
    );
    return toMilestone(milestone);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    milestoneId: string,
    fields: UpdateMilestoneInput,
  ) {
    const existing = await this.milestones.findById(clubId, milestoneId);
    if (!existing) {
      throw milestoneNotFound(milestoneId);
    }

    const currentTransitions = MILESTONE_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw milestoneInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!MILESTONE_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown milestone status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = MILESTONE_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw milestoneInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const updated = await this.milestones.update(clubId, milestoneId, {
      injuryId: fields.injuryId,
      title: fields.title,
      targetOn: fields.targetOn,
      status: fields.status
    });
    if (!updated) {
      throw milestoneNotFound(milestoneId);
    }

    const meta = domainEventMeta(clubId, actorId, "milestone", milestoneId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "achieved" && existing.status !== "achieved") {
      await outbox.append(
        createMilestoneEvent("achieved", toMilestone(updated), meta),
      );
      return toMilestone(updated);
    }
    await outbox.append(
      createMilestoneEvent(
        "updated",
        { milestoneId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toMilestone(updated);
  }

}

export async function getMilestoneService(): Promise<MilestoneService> {
  return new MilestoneService(await getDatabaseClient());
}
