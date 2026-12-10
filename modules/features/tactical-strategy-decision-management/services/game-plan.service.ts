import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  GamePlanRepository,
  toGamePlan,
} from "../repositories/game-plan.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  gamePlanNotFound,
  gamePlanInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createGamePlanEvent } from "../events/index.ts";
import {
  GAME_PLAN_STATUSES,
  GAME_PLAN_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface GamePlanListQuery {
  status?: string;
  fixtureId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateGamePlanInput {
  fixtureId?: string;
  title: string;
  formation?: string;
}

export interface UpdateGamePlanInput {
  fixtureId?: string;
  title?: string;
  formation?: string;
  status?: string;
}

export class GamePlanService {
  private readonly plans: GamePlanRepository;

  constructor(private readonly db: SqlClient) {
    this.plans = new GamePlanRepository(db);
  }

  async list(clubId: string, query: GamePlanListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !GAME_PLAN_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown game plan status: ${query.status}`);
    }

    const { rows, total } = await this.plans.list(clubId, {
      status: query.status,
      fixtureId: query.fixtureId,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toGamePlan), total, page, limit);
  }

  async get(clubId: string, gamePlanId: string) {
    const row = await this.plans.findById(clubId, gamePlanId);
    if (!row) {
      throw gamePlanNotFound(gamePlanId);
    }
    return toGamePlan(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateGamePlanInput,
    correlationId?: string,
  ) {
    const plan = await withTransaction(this.db, async (tx) => {
      const repo = new GamePlanRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        title: input.title,
        formation: input.formation,
      });

      await outbox.append(
        createGamePlanEvent(
          "created",
          toGamePlan(row),
          domainEventMeta(clubId, actorId, "game_plan", row.id, correlationId),
        ),
      );
      return row;
    });

    return toGamePlan(plan);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    gamePlanId: string,
    fields: UpdateGamePlanInput,
    correlationId?: string,
  ) {
    const existing = await this.plans.findById(clubId, gamePlanId);
    if (!existing) {
      throw gamePlanNotFound(gamePlanId);
    }

    // Archived plans are immutable.
    if (existing.status === "archived") {
      throw gamePlanInvalidTransition({
        reason: `Game plan ${gamePlanId} is archived`,
      });
    }

    if (fields.status !== undefined) {
      if (!GAME_PLAN_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown game plan status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          GAME_PLAN_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw gamePlanInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new GamePlanRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, gamePlanId, {
        fixtureId: fields.fixtureId,
        title: fields.title,
        formation: fields.formation,
        status: fields.status,
      });
      if (!row) {
        throw gamePlanNotFound(gamePlanId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "game_plan",
        gamePlanId,
        correlationId,
      );
      const mapped = toGamePlan(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey =
          fields.status === "approved"
            ? "approved"
            : fields.status === "archived"
              ? "archived"
              : fields.status === "draft"
                ? "rejected"
                : "updated";
        await outbox.append(
          createGamePlanEvent(eventKey, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createGamePlanEvent(
            "updated",
            { gamePlanId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toGamePlan(updated);
  }

  /** Approve a draft game plan (draft -> approved). */
  async approve(
    clubId: string,
    actorId: string | undefined,
    gamePlanId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      gamePlanId,
      "approved",
      "approved",
      correlationId,
    );
  }

  /**
   * Reject/revoke approval of a game plan. An approved plan
   * returns to draft for rework (approved -> draft); a draft
   * plan cannot be "rejected" because draft is already the
   * unapproved state.
   */
  async reject(
    clubId: string,
    actorId: string | undefined,
    gamePlanId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      gamePlanId,
      "draft",
      "rejected",
      correlationId,
    );
  }

  private async transition(
    clubId: string,
    actorId: string | undefined,
    gamePlanId: string,
    targetStatus: string,
    eventKey: "approved" | "rejected",
    correlationId?: string,
  ) {
    const existing = await this.plans.findById(clubId, gamePlanId);
    if (!existing) {
      throw gamePlanNotFound(gamePlanId);
    }
    if (
      !isValidTransition(
        GAME_PLAN_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw gamePlanInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new GamePlanRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, gamePlanId, {
        status: targetStatus,
      });
      if (!row) {
        throw gamePlanNotFound(gamePlanId);
      }

      await outbox.append(
        createGamePlanEvent(
          eventKey,
          toGamePlan(row),
          domainEventMeta(
            clubId,
            actorId,
            "game_plan",
            gamePlanId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toGamePlan(updated);
  }
}

export async function getGamePlanService(): Promise<GamePlanService> {
  return new GamePlanService(await getDatabaseClient());
}
