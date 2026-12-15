import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FixtureRepository,
} from "../repositories/fixture.repository.ts";
import {
  MatchdaySquadRepository,
  toMatchdaySquad,
} from "../repositories/matchday-squad.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fixtureNotFound,
  matchdaySquadNotFound,
  matchdaySquadInvalidTransition,
  matchdaySquadFixtureNotSelectable,
  matchdaySquadPlayerIneligible,
} from "../errors/index.ts";
import {
  DbMatchdayEligibilityChecker,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import type {
  MatchdayEligibilityChecker,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchdaySquadEvent } from "../events/index.ts";
import {
  MATCHDAY_SQUAD_STATUSES,
  domainEventMeta,
  nowIso,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchdaySquadListQuery {
  status?: string;
  fixtureId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchdaySquadInput {
  fixtureId: string;
  playerId: string;
  role?: string;
  status?: string;
}

export interface UpdateMatchdaySquadInput {
  role?: string;
  status?: string;
}

/** Fixture statuses for which squad selection is allowed. */
const SELECTABLE_FIXTURE_STATUSES = ["scheduled", "postponed"];

export class MatchdaySquadService {
  private readonly squads: MatchdaySquadRepository;
  private readonly fixtures: FixtureRepository;

  constructor(
    private readonly db: SqlClient,
    private readonly eligibility: MatchdayEligibilityChecker = new DbMatchdayEligibilityChecker(
      db,
    ),
  ) {
    this.squads = new MatchdaySquadRepository(db);
    this.fixtures = new FixtureRepository(db);
  }

  /**
   * Every path that puts a player into (or keeps a player in) a
   * matchday squad goes through the shared eligibility evaluation,
   * so this endpoint enforces exactly the same medical, injury and
   * suspension rules as squad-player-coordination. Excluding a
   * player is always allowed. Warnings do not block; blockers do and
   * are returned to the caller with explanations.
   */
  private async assertEligible(
    clubId: string,
    playerId: string,
  ): Promise<void> {
    const result = await this.eligibility.evaluate(clubId, playerId);
    if (!result.eligible) {
      throw matchdaySquadPlayerIneligible({
        playerId,
        blockers: result.blockers,
        warnings: result.warnings,
        unchecked: result.unchecked,
      });
    }
  }

  async list(clubId: string, query: MatchdaySquadListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHDAY_SQUAD_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown squad status: ${query.status}`);
    }

    const { rows, total } = await this.squads.list(clubId, {
      status: query.status,
      fixtureId: query.fixtureId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchdaySquad), total, page, limit);
  }

  async get(clubId: string, selectionId: string) {
    const row = await this.squads.findById(clubId, selectionId);
    if (!row) {
      throw matchdaySquadNotFound(selectionId);
    }
    return toMatchdaySquad(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchdaySquadInput,
    correlationId?: string,
  ) {
    const fixture = await this.fixtures.findById(clubId, input.fixtureId);
    if (!fixture) {
      throw fixtureNotFound(input.fixtureId);
    }
    if (!SELECTABLE_FIXTURE_STATUSES.includes(fixture.status)) {
      throw matchdaySquadFixtureNotSelectable({
        fixtureId: input.fixtureId,
        status: fixture.status,
      });
    }

    if (input.status && !MATCHDAY_SQUAD_STATUSES.includes(input.status as never)) {
      throw invalidInput(`Unknown squad status: ${input.status}`);
    }

    if (input.status !== "excluded") {
      await this.assertEligible(clubId, input.playerId);
    }

    const duplicate = await this.squads.findByFixtureAndPlayer(
      clubId,
      input.fixtureId,
      input.playerId,
    );
    if (duplicate) {
      throw invalidInput(
        "Player already has a squad selection for this fixture",
        { fixtureId: input.fixtureId, playerId: input.playerId },
      );
    }

    const selection = await this.squads.create({
      clubId,
      fixtureId: input.fixtureId,
      playerId: input.playerId,
      role: input.role,
      status: input.status,
    });

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "selected",
        toMatchdaySquad(selection),
        domainEventMeta(clubId, actorId, "matchday_squad", selection.id, correlationId),
      ),
    );

    return toMatchdaySquad(selection);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    fields: UpdateMatchdaySquadInput,
  ) {
    const existing = await this.squads.findById(clubId, selectionId);
    if (!existing) {
      throw matchdaySquadNotFound(selectionId);
    }

    if (existing.approval_status !== "pending") {
      throw matchdaySquadInvalidTransition({
        reason: `Squad selection is ${existing.approval_status}`,
      });
    }

    if (fields.status && !MATCHDAY_SQUAD_STATUSES.includes(fields.status as never)) {
      throw invalidInput(`Unknown squad status: ${fields.status}`);
    }

    // Moving a player back to selected/bench re-opens selection, so
    // it must pass the same eligibility rules as a new selection.
    if (fields.status && fields.status !== "excluded") {
      await this.assertEligible(clubId, existing.player_id);
    }

    const updated = await this.squads.update(clubId, selectionId, {
      role: fields.role,
      status: fields.status,
    });
    if (!updated) {
      throw matchdaySquadNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "updated",
        { selectionId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "matchday_squad", selectionId),
      ),
    );

    return toMatchdaySquad(updated);
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    const existing = await this.squads.findById(clubId, selectionId);
    if (!existing) {
      throw matchdaySquadNotFound(selectionId);
    }
    if (existing.approval_status !== "pending") {
      throw matchdaySquadInvalidTransition({
        from: existing.approval_status,
        to: "approved",
      });
    }

    // Re-check at approval time: the player may have been injured or
    // suspended since the selection was proposed. Excluded rows are
    // not being played, so they need no check.
    if (existing.status !== "excluded") {
      await this.assertEligible(clubId, existing.player_id);
    }

    const updated = await this.squads.update(clubId, selectionId, {
      approvalStatus: "approved",
      reviewedBy: actorId ?? null,
      reviewedAt: nowIso(),
    });
    if (!updated) {
      throw matchdaySquadNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "approved",
        toMatchdaySquad(updated),
        domainEventMeta(clubId, actorId, "matchday_squad", selectionId, correlationId),
      ),
    );

    return toMatchdaySquad(updated);
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    const existing = await this.squads.findById(clubId, selectionId);
    if (!existing) {
      throw matchdaySquadNotFound(selectionId);
    }
    if (existing.approval_status !== "pending") {
      throw matchdaySquadInvalidTransition({
        from: existing.approval_status,
        to: "rejected",
      });
    }

    const updated = await this.squads.update(clubId, selectionId, {
      approvalStatus: "rejected",
      status: "excluded",
      reviewedBy: actorId ?? null,
      reviewedAt: nowIso(),
    });
    if (!updated) {
      throw matchdaySquadNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "rejected",
        toMatchdaySquad(updated),
        domainEventMeta(clubId, actorId, "matchday_squad", selectionId, correlationId),
      ),
    );

    return toMatchdaySquad(updated);
  }
}

export async function getMatchdaySquadService(): Promise<MatchdaySquadService> {
  return new MatchdaySquadService(await getDatabaseClient());
}
