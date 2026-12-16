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
import {
  DbMatchdayEligibilityChecker,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import type {
  MatchdayEligibilityChecker,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import type { GamePlanRow } from "../repositories/game-plan.repository.ts";

/** Player entry inside the structured lineup JSONB payload. */
interface LineupPlayerEntry {
  playerId?: unknown;
  position?: unknown;
}

/** The documented lineup structure stored in the JSONB column. */
interface StructuredLineup {
  starters?: LineupPlayerEntry[];
  substitutes?: LineupPlayerEntry[];
  captainId?: unknown;
}

const GOALKEEPER_PATTERN = /^(gk|goalkeeper|goal\s?kicker)$/i;

function isGoalkeeper(entry: LineupPlayerEntry): boolean {
  return (
    typeof entry.position === "string" &&
    GOALKEEPER_PATTERN.test(entry.position.trim())
  );
}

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

  constructor(
    private readonly db: SqlClient,
    private readonly eligibility: MatchdayEligibilityChecker =
      new DbMatchdayEligibilityChecker(db),
  ) {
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

  /**
   * Validate a structured lineup payload against the club's squad
   * and the shared matchday-eligibility rules. Legacy payloads
   * without a `starters` array are passed through untouched so
   * older clients keep working; the tactical board always writes
   * the structured shape.
   *
   * Rules enforced here:
   *   - exactly 11 starting players
   *   - no duplicate players across starters, substitutes and captain
   *   - every player must exist in this club's squad
   *   - at most one goalkeeper in the starting XI
   *   - the captain must be one of the starters
   *   - no player with matchday-eligibility blockers (injury,
   *     suspension, availability, registration, contract, permit)
   */
  private async assertLineupValid(
    clubId: string,
    lineup: Record<string, unknown> | undefined,
    plan: GamePlanRow,
  ) {
    if (!lineup || typeof lineup !== "object") {
      return;
    }
    const payload = lineup as StructuredLineup;
    const hasStructuredShape =
      Array.isArray(payload.starters) || Array.isArray(payload.substitutes);
    if (!hasStructuredShape) {
      return;
    }

    const starters = payload.starters ?? [];
    const substitutes = payload.substitutes ?? [];

    if (starters.length !== 11) {
      throw invalidInput(
        `A lineup must have exactly 11 starting players (received ${starters.length})`,
      );
    }

    const starterIds: string[] = [];
    for (const entry of starters) {
      if (typeof entry?.playerId !== "string" || !entry.playerId) {
        throw invalidInput("Every starter must reference a playerId");
      }
      starterIds.push(entry.playerId);
    }

    const subIds: string[] = [];
    for (const entry of substitutes) {
      if (typeof entry?.playerId !== "string" || !entry.playerId) {
        throw invalidInput("Every substitute must reference a playerId");
      }
      subIds.push(entry.playerId);
    }

    const allIds = [...starterIds, ...subIds];
    const seen = new Set<string>();
    for (const id of allIds) {
      if (seen.has(id)) {
        throw invalidInput(`Player ${id} appears more than once in the lineup`);
      }
      seen.add(id);
    }

    const goalkeeperCount = starters.filter(isGoalkeeper).length;
    if (goalkeeperCount > 1) {
      throw invalidInput(
        "A lineup can only have one goalkeeper in the starting XI",
      );
    }

    if (typeof payload.captainId === "string" && payload.captainId) {
      if (!starterIds.includes(payload.captainId)) {
        throw invalidInput(
          "The captain must be one of the starting players",
        );
      }
    }

    // Squad membership: every referenced player must belong to this
    // club's squad_players table.
    for (const playerId of allIds) {
      const result = await this.db.query<{ id: string; status: string }>(
        `SELECT * FROM squad_players
         WHERE club_id = $1 AND id = $2`,
        [clubId, playerId],
      );
      const player = result.rows[0];
      if (!player) {
        throw invalidInput(
          `Player ${playerId} is not in this club's squad`,
        );
      }
      if (player.status !== "active") {
        throw invalidInput(
          `Player ${playerId} is not active in the squad (status: ${player.status})`,
        );
      }
    }

    // Shared matchday eligibility: evaluated against the game
    // plan's fixture so competition rules, contracts, permits and
    // registration are checked for the right date and competition.
    const context = plan.fixture_id
      ? { fixtureId: plan.fixture_id }
      : undefined;
    for (const playerId of allIds) {
      const result = await this.eligibility.evaluate(
        clubId,
        playerId,
        context,
      );
      if (!result.eligible) {
        const reasons = result.blockers
          .map((b) => `${b.code}: ${b.message}`)
          .join("; ");
        throw invalidInput(
          `Player ${playerId} is not eligible for selection (${reasons})`,
        );
      }
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateLineupInput,
    correlationId?: string,
  ) {
    const plan = await this.assertEditablePlan(clubId, input.gamePlanId);
    await this.assertLineupValid(clubId, input.lineup, plan);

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
    const plan = await this.assertEditablePlan(clubId, targetPlanId);
    if (fields.lineup !== undefined) {
      await this.assertLineupValid(clubId, fields.lineup, plan);
    }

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
