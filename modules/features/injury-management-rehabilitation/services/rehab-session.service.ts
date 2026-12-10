import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RehabSessionRepository,
  toRehabSession,
  RehabPlanRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invalidInput,
  rehabSessionInvalidTransition,
  rehabSessionNotFound,
  rehabSessionPlanNotFound
} from "../errors/index.ts";
import { createRehabSessionEvent } from "../events/index.ts";
import {
  REHAB_SESSION_STATUSES,
  REHAB_SESSION_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

export interface RehabSessionListQuery {
  status?: string;
  rehabPlanId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRehabSessionInput {
  rehabPlanId: string;
  scheduledAt: string;
}

export interface UpdateRehabSessionInput {
  rehabPlanId?: string | null;
  scheduledAt?: string | null;
  status?: string | null;
}

export class RehabSessionService {
  private readonly rehabSessions: RehabSessionRepository;
  private readonly rehabPlans: RehabPlanRepository;
  constructor(private readonly db: SqlClient) {
    this.rehabSessions = new RehabSessionRepository(db);
    this.rehabPlans = new RehabPlanRepository(db);
  }

  async list(clubId: string, query: RehabSessionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REHAB_SESSION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown rehabSession status: ${query.status}`);
    }
    const { rows, total } = await this.rehabSessions.list(clubId, {
      status: query.status, rehabPlanId: query.rehabPlanId, page, limit,
    });

    return paginatedResult(rows.map(toRehabSession), total, page, limit);
  }

  async get(clubId: string, rehabSessionId: string) {
    const row = await this.rehabSessions.findById(clubId, rehabSessionId);
    if (!row) {
      throw rehabSessionNotFound(rehabSessionId);
    }
    return toRehabSession(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRehabSessionInput,
    correlationId?: string,
  ) {
    const plan = await this.rehabPlans.findById(clubId, input.rehabPlanId);
    if (!plan) {
      throw rehabSessionPlanNotFound(input.rehabPlanId);
    }
    const rehabSession = await this.rehabSessions.create({
      clubId,
      rehabPlanId: input.rehabPlanId,
      scheduledAt: input.scheduledAt
    });

    await new EventOutboxWriter(this.db).append(
      createRehabSessionEvent(
        "created",
        toRehabSession(rehabSession),
        domainEventMeta(clubId, actorId, "rehabSession", rehabSession.id, correlationId),
      ),
    );
    return toRehabSession(rehabSession);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    rehabSessionId: string,
    fields: UpdateRehabSessionInput,
  ) {
    const existing = await this.rehabSessions.findById(clubId, rehabSessionId);
    if (!existing) {
      throw rehabSessionNotFound(rehabSessionId);
    }

    const currentTransitions = REHAB_SESSION_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw rehabSessionInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!REHAB_SESSION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown rehabSession status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = REHAB_SESSION_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw rehabSessionInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const updated = await this.rehabSessions.update(clubId, rehabSessionId, {
      rehabPlanId: fields.rehabPlanId,
      scheduledAt: fields.scheduledAt,
      status: fields.status
    });
    if (!updated) {
      throw rehabSessionNotFound(rehabSessionId);
    }

    const meta = domainEventMeta(clubId, actorId, "rehabSession", rehabSessionId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "attended" && existing.status !== "attended") {
      await outbox.append(
        createRehabSessionEvent("attended", toRehabSession(updated), meta),
      );
      return toRehabSession(updated);
    }
    if (fields.status === "missed" && existing.status !== "missed") {
      await outbox.append(
        createRehabSessionEvent("missed", toRehabSession(updated), meta),
      );
      return toRehabSession(updated);
    }
    await outbox.append(
      createRehabSessionEvent(
        "updated",
        { rehabSessionId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toRehabSession(updated);
  }

}

export async function getRehabSessionService(): Promise<RehabSessionService> {
  return new RehabSessionService(await getDatabaseClient());
}
