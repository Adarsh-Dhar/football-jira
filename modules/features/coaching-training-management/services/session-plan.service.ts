import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SessionPlanRepository,
  toSessionPlan,
} from "../repositories/session-plan.repository.ts";
import { SessionRepository } from "../repositories/session.repository.ts";
import { DrillRepository } from "../repositories/drill.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  sessionPlanNotFound,
  sessionPlanInvalidStatus,
  sessionPlanSessionNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSessionPlanEvent } from "../events/index.ts";
import {
  SESSION_PLAN_STATUSES,
  SESSION_PLAN_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SessionPlanListQuery {
  status?: string;
  sessionId?: string;
  page?: number;
  pageSize?: number;
}

/**
 * One ordered drill block inside a session plan. Mirrors
 * sessionPlanDrillSchema in schemas/session-plans.schemas.ts.
 */
export interface SessionPlanDrill {
  drillId: string;
  order: number;
  durationMinutes?: number;
  groupId?: string;
  coachingNotes?: string;
}

export interface CreateSessionPlanInput {
  sessionId: string;
  objectives?: string;
  drills?: SessionPlanDrill[];
}

export interface UpdateSessionPlanInput {
  sessionId?: string;
  objectives?: string | null;
  drills?: SessionPlanDrill[] | null;
}

export class SessionPlanService {
  private readonly plans: SessionPlanRepository;
  private readonly sessions: SessionRepository;
  private readonly drills: DrillRepository;

  constructor(private readonly db: SqlClient) {
    this.plans = new SessionPlanRepository(db);
    this.sessions = new SessionRepository(db);
    this.drills = new DrillRepository(db);
  }

  async list(clubId: string, query: SessionPlanListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SESSION_PLAN_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown session plan status: ${query.status}`);
    }

    const { rows, total } = await this.plans.list(clubId, {
      status: query.status,
      sessionId: query.sessionId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSessionPlan), total, page, limit);
  }

  async get(clubId: string, planId: string) {
    const row = await this.plans.findById(clubId, planId);
    if (!row) {
      throw sessionPlanNotFound(planId);
    }
    return toSessionPlan(row);
  }

  private async assertEditableSession(
    clubId: string,
    sessionId: string,
  ) {
    const session = await this.sessions.findById(clubId, sessionId);
    if (!session) {
      throw sessionPlanSessionNotFound(sessionId);
    }
    if (session.status === "cancelled") {
      throw invalidInput(
        "Cannot prepare a plan for a cancelled session",
        { sessionId },
      );
    }
    return session;
  }

  /**
   * Every drillId in a plan must reference an active drill in the
   * club's own library. Unknown or retired drills are rejected so a
   * plan can never point at drills the club does not have.
   */
  private async assertValidDrills(
    clubId: string,
    drills: SessionPlanDrill[] | null | undefined,
  ) {
    if (!drills || drills.length === 0) {
      return;
    }
    const invalid: string[] = [];
    for (const entry of drills) {
      const drill = await this.drills.findById(clubId, entry.drillId);
      if (!drill || drill.status !== "active") {
        invalid.push(entry.drillId);
      }
    }
    if (invalid.length > 0) {
      throw invalidInput(
        "Session plan references unknown or retired drills",
        { drillIds: invalid },
      );
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSessionPlanInput,
    correlationId?: string,
  ) {
    await this.assertEditableSession(clubId, input.sessionId);
    await this.assertValidDrills(clubId, input.drills);

    const plan = await this.plans.create({
      clubId,
      sessionId: input.sessionId,
      objectives: input.objectives,
      drills: input.drills,
    });

    await new EventOutboxWriter(this.db).append(
      createSessionPlanEvent(
        "created",
        toSessionPlan(plan),
        domainEventMeta(clubId, actorId, "session_plan", plan.id, correlationId),
      ),
    );

    return toSessionPlan(plan);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    fields: UpdateSessionPlanInput,
  ) {
    const existing = await this.plans.findById(clubId, planId);
    if (!existing) {
      throw sessionPlanNotFound(planId);
    }

    // Approved plans are immutable; reject them first.
    if (existing.status !== "draft") {
      throw sessionPlanInvalidStatus({
        reason: `Plan is ${existing.status}; only draft plans can be edited`,
      });
    }

    const targetSessionId = fields.sessionId ?? existing.session_id;
    if (targetSessionId !== existing.session_id) {
      await this.assertEditableSession(clubId, targetSessionId);
    }
    await this.assertValidDrills(clubId, fields.drills);

    const updated = await this.plans.update(clubId, planId, {
      sessionId: fields.sessionId,
      objectives: fields.objectives,
      drills: fields.drills,
    });
    if (!updated) {
      throw sessionPlanNotFound(planId);
    }

    await new EventOutboxWriter(this.db).append(
      createSessionPlanEvent(
        "updated",
        { planId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "session_plan", planId),
      ),
    );

    return toSessionPlan(updated);
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    correlationId?: string,
  ) {
    const existing = await this.plans.findById(clubId, planId);
    if (!existing) {
      throw sessionPlanNotFound(planId);
    }
    if (existing.status !== "draft") {
      throw sessionPlanInvalidStatus({
        from: existing.status,
        to: "approved",
      });
    }

    const updated = await this.plans.update(clubId, planId, {
      status: "approved",
    });
    if (!updated) {
      throw sessionPlanNotFound(planId);
    }

    await new EventOutboxWriter(this.db).append(
      createSessionPlanEvent(
        "approved",
        toSessionPlan(updated),
        domainEventMeta(clubId, actorId, "session_plan", planId, correlationId),
      ),
    );

    return toSessionPlan(updated);
  }

  /**
   * Reject a draft plan back for revision. The schema only
   * stores draft/approved, so rejection keeps the plan in
   * draft and records the decision as an event + audit trail.
   */
  async reject(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    correlationId?: string,
  ) {
    const existing = await this.plans.findById(clubId, planId);
    if (!existing) {
      throw sessionPlanNotFound(planId);
    }
    if (existing.status !== "draft") {
      throw sessionPlanInvalidStatus({
        from: existing.status,
        to: "rejected",
      });
    }

    await new EventOutboxWriter(this.db).append(
      createSessionPlanEvent(
        "rejected",
        toSessionPlan(existing),
        domainEventMeta(clubId, actorId, "session_plan", planId, correlationId),
      ),
    );

    return toSessionPlan(existing);
  }
}

export async function getSessionPlanService(): Promise<SessionPlanService> {
  return new SessionPlanService(await getDatabaseClient());
}
