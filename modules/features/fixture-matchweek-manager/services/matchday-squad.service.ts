import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { withTransaction } from "../../academy-youth-development/database/index.ts";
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
  acquireEligibilityCompetitionLocks,
  acquireEligibilityLock,
  resolveEligibilityCompetition,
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

  /** Checker bound to the transaction when the default DB checker is in use. */
  private txEligibility(tx: SqlClient): MatchdayEligibilityChecker {
    return this.eligibility instanceof DbMatchdayEligibilityChecker
      ? new DbMatchdayEligibilityChecker(tx)
      : this.eligibility;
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
    // Eligibility evaluation, the per-player advisory lock and the
    // insert share one transaction so a player cannot become
    // ineligible between validation and the write without the lock
    // serialising the competing update.
    return withTransaction(this.db, async (tx) => {
      const fixtures = new FixtureRepository(tx);
      const squads = new MatchdaySquadRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      let eligibilitySnapshot: unknown;

      const fixture = await fixtures.findById(clubId, input.fixtureId);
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
        // Competition lock first, then the per-player lock, so a
        // competition-rule change cannot race this selection.
        const competition = await resolveEligibilityCompetition(tx, clubId, {
          fixtureId: input.fixtureId,
        });
        await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
        await acquireEligibilityLock(tx, clubId, input.playerId);
        const result = await eligibility.evaluate(
          clubId,
          input.playerId,
          { fixtureId: input.fixtureId },
        );
        if (!result.eligible) {
          throw matchdaySquadPlayerIneligible({
            playerId: input.playerId,
            blockers: result.blockers,
            warnings: result.warnings,
            unchecked: result.unchecked,
          });
        }
        eligibilitySnapshot = result;
      }

      const duplicate = await squads.findByFixtureAndPlayer(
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

      const selection = await squads.create({
        clubId,
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        role: input.role,
        status: input.status,
        eligibilitySnapshot,
      });

      await outbox.append(
        createMatchdaySquadEvent(
          "selected",
          toMatchdaySquad(selection),
          domainEventMeta(clubId, actorId, "matchday_squad", selection.id, correlationId),
        ),
      );

      return toMatchdaySquad(selection);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    fields: UpdateMatchdaySquadInput,
  ) {
    return withTransaction(this.db, async (tx) => {
      const squads = new MatchdaySquadRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      const existing = await squads.findById(clubId, selectionId);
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
      let eligibilitySnapshot: unknown;
      if (fields.status && fields.status !== "excluded") {
        const competition = await resolveEligibilityCompetition(tx, clubId, {
          fixtureId: existing.fixture_id,
        });
        await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
        await acquireEligibilityLock(tx, clubId, existing.player_id);
        const result = await eligibility.evaluate(
          clubId,
          existing.player_id,
          { fixtureId: existing.fixture_id },
        );
        if (!result.eligible) {
          throw matchdaySquadPlayerIneligible({
            playerId: existing.player_id,
            blockers: result.blockers,
            warnings: result.warnings,
            unchecked: result.unchecked,
          });
        }
        eligibilitySnapshot = result;
      }

      const updated = await squads.update(clubId, selectionId, {
        role: fields.role,
        status: fields.status,
        eligibilitySnapshot,
      });
      if (!updated) {
        throw matchdaySquadNotFound(selectionId);
      }

      await outbox.append(
        createMatchdaySquadEvent(
          "updated",
          { selectionId, changes: Object.keys(fields) },
          domainEventMeta(clubId, actorId, "matchday_squad", selectionId),
        ),
      );

      return toMatchdaySquad(updated);
    });
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const squads = new MatchdaySquadRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      const existing = await squads.findById(clubId, selectionId);
      if (!existing) {
        throw matchdaySquadNotFound(selectionId);
      }
      if (existing.approval_status !== "pending") {
        throw matchdaySquadInvalidTransition({
          from: existing.approval_status,
          to: "approved",
        });
      }

      let eligibilitySnapshot: unknown;

      // Re-check at approval (finalisation) time under the lock:
      // the player may have been injured, suspended, deregistered
      // or had a contract lapse since selection. Excluded rows are
      // not being played, so they need no check.
      if (existing.status !== "excluded") {
        const competition = await resolveEligibilityCompetition(tx, clubId, {
          fixtureId: existing.fixture_id,
        });
        await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
        await acquireEligibilityLock(tx, clubId, existing.player_id);
        const result = await eligibility.evaluate(
          clubId,
          existing.player_id,
          { fixtureId: existing.fixture_id },
        );
        // Approval is the FINAL selection step: it requires verified
        // eligibility, not merely the absence of blockers. A player
        // whose mandatory checks could not be completed must not be
        // approved even when nothing has blocked them yet.
        if (!result.canFinalize) {
          throw matchdaySquadPlayerIneligible({
            playerId: existing.player_id,
            blockers: result.blockers,
            warnings: result.warnings,
            unchecked: result.unchecked,
          });
        }
        eligibilitySnapshot = result;
      }

      const updated = await squads.update(clubId, selectionId, {
        approvalStatus: "approved",
        reviewedBy: actorId ?? null,
        reviewedAt: nowIso(),
        eligibilitySnapshot,
      });
      if (!updated) {
        throw matchdaySquadNotFound(selectionId);
      }

      await outbox.append(
        createMatchdaySquadEvent(
          "approved",
          toMatchdaySquad(updated),
          domainEventMeta(clubId, actorId, "matchday_squad", selectionId, correlationId),
        ),
      );

      return toMatchdaySquad(updated);
    });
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
