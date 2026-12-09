import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  coachNotFound,
  developmentPlanNotFound,
  invalidGoalTransition,
  playerNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createDevelopmentEvent } from "../events/index.ts";
import { CoachRepository } from "../repositories/coach.repository.ts";
import {
  DevelopmentRepository,
  toGoal,
  toPlan,
  toReview,
} from "../repositories/development.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const PLAN_STATUSES = [
  "draft",
  "active",
  "completed",
  "archived",
] as const;

const GOAL_STATUSES = [
  "not_started",
  "in_progress",
  "achieved",
  "partially_achieved",
  "abandoned",
] as const;

/** Allowed goal lifecycle moves. */
const GOAL_TRANSITIONS: Record<string, readonly string[]> = {
  not_started: ["in_progress", "abandoned"],
  in_progress: ["achieved", "partially_achieved", "abandoned", "not_started"],
  partially_achieved: ["in_progress", "achieved", "abandoned"],
  achieved: [],
  abandoned: ["in_progress"],
};

export interface PlanListQuery {
  playerId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CreatePlanInput {
  playerId: string;
  title: string;
  periodStart?: string;
  periodEnd?: string;
}

export interface CreateGoalInput {
  title: string;
  description?: string;
  targetDate?: string;
  metric?: string;
  category?: string;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "development_plan",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function isoDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export class DevelopmentService {
  private readonly plans: DevelopmentRepository;
  private readonly players: PlayerRepository;
  private readonly coaches: CoachRepository;

  constructor(private readonly db: SqlClient) {
    this.plans = new DevelopmentRepository(db);
    this.players = new PlayerRepository(db);
    this.coaches = new CoachRepository(db);
  }

  async listPlans(clubId: string, query: PlanListQuery) {
    const { rows, total } = await this.plans.listPlans(clubId, {
      playerId: query.playerId,
      status: query.status,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toPlan),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async getPlan(clubId: string, planId: string) {
    const plan = await this.plans.findPlan(clubId, planId);
    if (!plan) {
      throw developmentPlanNotFound(planId);
    }
    const goals = await this.plans.listGoals(clubId, planId);
    const reviews = await this.plans.listReviews(clubId, planId);

    return {
      ...toPlan(plan),
      goals: goals.map(toGoal),
      reviews: reviews.map(toReview),
    };
  }

  async createPlan(
    clubId: string,
    actorId: string | undefined,
    input: CreatePlanInput,
    correlationId?: string,
  ) {
    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw playerNotFound(input.playerId);
    }

    const periodStart =
      input.periodStart ?? isoDateOnly(new Date());
    const periodEnd =
      input.periodEnd ??
      isoDateOnly(
        new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      );

    if (periodEnd < periodStart) {
      throw new HttpError(
        400,
        "Plan period end must be on or after its start",
        { code: "validation_error" },
      );
    }

    const plan = await withTransaction(this.db, async (tx) => {
      const repo = new DevelopmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.createPlan({
        clubId,
        playerId: input.playerId,
        title: input.title,
        periodStart,
        periodEnd,
        createdBy: actorId,
      });

      await outbox.append(
        createDevelopmentEvent(
          "planCreated",
          toPlan(row),
          domainEventMeta(
            clubId,
            actorId,
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toPlan(plan);
  }

  async updatePlan(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    fields: {
      title?: string;
      periodStart?: string;
      periodEnd?: string;
      status?: string;
      coachId?: string;
    },
  ) {
    const existing = await this.plans.findPlan(clubId, planId);
    if (!existing) {
      throw developmentPlanNotFound(planId);
    }

    if (
      fields.status &&
      !PLAN_STATUSES.includes(fields.status as never)
    ) {
      throw new HttpError(400, `Unknown plan status: ${fields.status}`, {
        code: "validation_error",
      });
    }
    if (fields.coachId) {
      const coach = await this.coaches.findById(clubId, fields.coachId);
      if (!coach) {
        throw coachNotFound(fields.coachId);
      }
    }

    const updated = await this.plans.updatePlan(clubId, planId, fields);
    if (!updated) {
      throw developmentPlanNotFound(planId);
    }

    await new EventOutboxWriter(this.db).append(
      createDevelopmentEvent(
        "planUpdated",
        { planId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, planId),
      ),
    );

    return toPlan(updated);
  }

  async addGoal(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    input: CreateGoalInput,
    correlationId?: string,
  ) {
    const plan = await this.plans.findPlan(clubId, planId);
    if (!plan) {
      throw developmentPlanNotFound(planId);
    }
    if (plan.status === "archived") {
      throw new HttpError(400, "Cannot add goals to an archived plan", {
        code: "validation_error",
      });
    }

    const goal = await withTransaction(this.db, async (tx) => {
      const repo = new DevelopmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.addGoal({
        clubId,
        planId,
        playerId: plan.player_id,
        category: input.category ?? "technical",
        title: input.title,
        description: input.description,
        targetDate: input.targetDate,
        metric: input.metric,
      });

      // First goal on a draft plan activates it.
      if (plan.status === "draft") {
        await repo.updatePlan(clubId, planId, { status: "active" });
      }

      await outbox.append(
        createDevelopmentEvent(
          "planUpdated",
          { planId, goalAdded: row.id },
          domainEventMeta(
            clubId,
            actorId,
            planId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toGoal(goal);
  }

  async updateGoal(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    goalId: string,
    fields: {
      title?: string;
      description?: string;
      targetDate?: string;
      metric?: string;
      category?: string;
      status?: string;
      progress?: number;
    },
  ) {
    const goal = await this.plans.findGoal(clubId, planId, goalId);
    if (!goal) {
      throw new HttpError(404, "Goal not found", {
        code: "not_found",
      });
    }

    if (fields.status) {
      if (
        !GOAL_STATUSES.includes(fields.status as never)
      ) {
        throw new HttpError(400, `Unknown goal status: ${fields.status}`, {
          code: "validation_error",
        });
      }
      if (
        fields.status !== goal.status &&
        !GOAL_TRANSITIONS[goal.status]?.includes(fields.status)
      ) {
        throw invalidGoalTransition(goal.status, fields.status);
      }
    }

    if (
      fields.progress !== undefined &&
      (fields.progress < 0 || fields.progress > 100)
    ) {
      throw new HttpError(400, "Progress must be between 0 and 100", {
        code: "validation_error",
      });
    }

    const updated = await this.plans.updateGoal(
      clubId,
      planId,
      goalId,
      fields,
    );
    if (!updated) {
      throw new HttpError(404, "Goal not found", {
        code: "not_found",
      });
    }

    if (fields.status === "achieved") {
      await new EventOutboxWriter(this.db).append(
        createDevelopmentEvent(
          "goalCompleted",
          { planId, goalId, playerId: goal.player_id },
          domainEventMeta(clubId, actorId, planId),
        ),
      );
    }

    return toGoal(updated);
  }

  async completeGoal(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    goalId: string,
    outcome?: string,
  ) {
    const goal = await this.plans.findGoal(clubId, planId, goalId);
    if (!goal) {
      throw new HttpError(404, "Goal not found", {
        code: "not_found",
      });
    }

    const allowed = GOAL_TRANSITIONS[goal.status] ?? [];
    if (
      goal.status !== "achieved" &&
      !allowed.includes("achieved")
    ) {
      throw invalidGoalTransition(goal.status, "achieved");
    }

    const updated = await this.plans.updateGoal(
      clubId,
      planId,
      goalId,
      {
        status: "achieved",
        progress: 100,
        description: outcome
          ? `${goal.description ?? ""}\nOutcome: ${outcome}`.trim()
          : goal.description ?? undefined,
      },
    );
    if (!updated) {
      throw new HttpError(404, "Goal not found", {
        code: "not_found",
      });
    }

    await new EventOutboxWriter(this.db).append(
      createDevelopmentEvent(
        "goalCompleted",
        {
          planId,
          goalId,
          playerId: goal.player_id,
          outcome,
        },
        domainEventMeta(clubId, actorId, planId),
      ),
    );

    return toGoal(updated);
  }

  async scheduleReview(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    input: { scheduledAt: string; notes?: string },
    correlationId?: string,
  ) {
    const plan = await this.plans.findPlan(clubId, planId);
    if (!plan) {
      throw developmentPlanNotFound(planId);
    }
    if (!actorId) {
      throw new HttpError(400, "Reviewer identity is required", {
        code: "validation_error",
      });
    }

    const review = await withTransaction(this.db, async (tx) => {
      const repo = new DevelopmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.addReview({
        clubId,
        planId,
        reviewerId: actorId,
        summary: input.notes ?? "Scheduled development review",
        scheduledFor: input.scheduledAt,
        status: "scheduled",
      });

      await outbox.append(
        createDevelopmentEvent(
          "reviewScheduled",
          {
            planId,
            reviewId: row.id,
            scheduledAt: input.scheduledAt,
          },
          domainEventMeta(
            clubId,
            actorId,
            planId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toReview(review);
  }

  async recordFeedback(
    clubId: string,
    actorId: string | undefined,
    planId: string,
    input: { note: string; rating?: number },
    correlationId?: string,
  ) {
    const plan = await this.plans.findPlan(clubId, planId);
    if (!plan) {
      throw developmentPlanNotFound(planId);
    }
    if (!actorId) {
      throw new HttpError(400, "Reviewer identity is required", {
        code: "validation_error",
      });
    }

    const review = await withTransaction(this.db, async (tx) => {
      const repo = new DevelopmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.addFeedback({
        clubId,
        planId,
        reviewerId: actorId,
        note: input.note,
        rating: input.rating,
      });

      await outbox.append(
        createDevelopmentEvent(
          "reviewCompleted",
          {
            planId,
            reviewId: row.id,
            rating: input.rating,
          },
          domainEventMeta(
            clubId,
            actorId,
            planId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toReview(review);
  }

  async getHistory(clubId: string, planId: string) {
    const plan = await this.plans.findPlan(clubId, planId);
    if (!plan) {
      throw developmentPlanNotFound(planId);
    }

    const [goals, reviews] = await Promise.all([
      this.plans.listGoals(clubId, planId),
      this.plans.listReviews(clubId, planId),
    ]);

    return {
      goals: goals.map(toGoal),
      reviews: reviews.map(toReview),
    };
  }
}

export async function getDevelopmentService(): Promise<DevelopmentService> {
  return new DevelopmentService(await getDatabaseClient());
}
