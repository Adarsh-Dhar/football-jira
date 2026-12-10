import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { GamePlanRepository } from "../repositories/game-plan.repository.ts";
import {
  LineupRepository,
  toLineup,
} from "../repositories/lineup.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  gamePlanNotFound,
  lineupNotFound,
  lineupInvalidTransition,
  lineupPlanNotEditable,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createLineupEvent } from "../events/index.ts";
import {
  LINEUP_STATUSES,
  LINEUP_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface LineupListQuery {
  status?: string;
  gamePlanId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateLineupInput {
  gamePlanId: string;
  lineup?: Record<string, unknown>;
}

export interface UpdateLineupInput {
  gamePlanId?: string;
  lineup?: Record<string, unknown>;
  status?: string;
}

export class LineupService {
  private readonly lineups: LineupRepository;
  private readonly plans: GamePlanRepository;

  constructor(private readonly db: SqlClient) {
    this.lineups = new LineupRepository(db);
    this.plans = new GamePlanRepository(db);
  }

  async list(clubId: string, query: LineupListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !LINEUP_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown lineup status: ${query.status}`);
    }

    const { rows, total } = await this.lineups.list(clubId, {
      status: query.status,
      gamePlanId: query.gamePlanId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toLineup), total, page, limit);
  }

  async get(clubId: string, lineupId: string) {
    const row = await this.lineups.findById(clubId, lineupId);
    if (!row) {
      throw lineupNotFound(lineupId);
    }
    return toLineup(row);
  }

  /** Archived game plans can no longer take lineup changes. */
  private async assertEditablePlan(
    clubId: string,
    gamePlanId: string,
  ) {
    const plan = await this.plans.findById(clubId, gamePlanId);
    if (!plan) {
      throw gamePlanNotFound(gamePlanId);
    }
    if (plan.status === "archived") {
      throw lineupPlanNotEditable({ gamePlanId });
    }
    return plan;
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateLineupInput,
    correlationId?: string,
  ) {
    await this.assertEditablePlan(clubId, input.gamePlanId);

    const lineup = await withTransaction(this.db, async (tx) => {
      const repo = new LineupRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        gamePlanId: input.gamePlanId,
        lineup: input.lineup,
      });

      await outbox.append(
        createLineupEvent(
          "created",
          toLineup(row),
          domainEventMeta(clubId, actorId, "lineup", row.id, correlationId),
        ),
      );
      return row;
    });

    return toLineup(lineup);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    lineupId: string,
    fields: UpdateLineupInput,
    correlationId?: string,
  ) {
    const existing = await this.lineups.findById(clubId, lineupId);
    if (!existing) {
      throw lineupNotFound(lineupId);
    }

    const targetPlanId = fields.gamePlanId ?? existing.game_plan_id;
    await this.assertEditablePlan(clubId, targetPlanId);

    if (fields.status !== undefined) {
      if (!LINEUP_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown lineup status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          LINEUP_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw lineupInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LineupRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, lineupId, {
        gamePlanId: fields.gamePlanId,
        lineup: fields.lineup,
        status: fields.status,
      });
      if (!row) {
        throw lineupNotFound(lineupId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "lineup",
        lineupId,
        correlationId,
      );
      const mapped = toLineup(row);

      if (fields.status === "confirmed" && existing.status !== "confirmed") {
        await outbox.append(
          createLineupEvent("confirmed", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else if (fields.status === "draft" && existing.status !== "draft") {
        await outbox.append(
          createLineupEvent("rejected", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createLineupEvent(
            "updated",
            { lineupId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toLineup(updated);
  }

  /** Confirm a draft lineup (draft -> confirmed/announced). */
  async approve(
    clubId: string,
    actorId: string | undefined,
    lineupId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      lineupId,
      "confirmed",
      "confirmed",
      correlationId,
    );
  }

  /** Reject a confirmed lineup back to draft for rework. */
  async reject(
    clubId: string,
    actorId: string | undefined,
    lineupId: string,
    correlationId?: string,
  ) {
    return this.transition(
      clubId,
      actorId,
      lineupId,
      "draft",
      "rejected",
      correlationId,
    );
  }

  private async transition(
    clubId: string,
    actorId: string | undefined,
    lineupId: string,
    targetStatus: string,
    eventKey: "confirmed" | "rejected",
    correlationId?: string,
  ) {
    const existing = await this.lineups.findById(clubId, lineupId);
    if (!existing) {
      throw lineupNotFound(lineupId);
    }
    await this.assertEditablePlan(clubId, existing.game_plan_id);
    if (
      !isValidTransition(
        LINEUP_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw lineupInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LineupRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, lineupId, {
        status: targetStatus,
      });
      if (!row) {
        throw lineupNotFound(lineupId);
      }

      await outbox.append(
        createLineupEvent(
          eventKey,
          toLineup(row),
          domainEventMeta(
            clubId,
            actorId,
            "lineup",
            lineupId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toLineup(updated);
  }
}

export async function getLineupService(): Promise<LineupService> {
  return new LineupService(await getDatabaseClient());
}
