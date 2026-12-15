import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { withTransaction } from "../../academy-youth-development/database/index.ts";
import {
  SquadSelectionRepository,
  toSquadSelection,
} from "../repositories/selection.repository.ts";
import { SquadPlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  selectionNotFound,
  selectionInvalidStatus,
  selectionDuplicate,
  selectionPlayerUnavailable,
  selectionPlayerNotFound,
  invalidInput,
} from "../errors/index.ts";
import { createSelectionEvent } from "../events/index.ts";
import {
  DbMatchdayEligibilityChecker,
  acquireEligibilityCompetitionLocks,
  acquireEligibilityLock,
  resolveEligibilityCompetition,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import type { MatchdayEligibilityChecker } from "../../../shared/eligibility/matchday-eligibility.ts";
import {
  SELECTION_STATUSES,
  SELECTION_STATUS_TRANSITIONS,
  SELECTION_TYPES,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SquadSelectionListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSquadSelectionInput {
  fixtureId: string;
  playerId: string;
  selectionType?: string;
}

export interface UpdateSquadSelectionInput {
  selectionType?: string;
}

export class SquadSelectionService {
  private readonly selections: SquadSelectionRepository;
  private readonly players: SquadPlayerRepository;

  constructor(
    private readonly db: SqlClient,
    private readonly eligibility: MatchdayEligibilityChecker =
      new DbMatchdayEligibilityChecker(db),
  ) {
    this.selections = new SquadSelectionRepository(db);
    this.players = new SquadPlayerRepository(db);
  }

  /** Checker bound to the transaction when the default DB checker is in use. */
  private txEligibility(tx: SqlClient): MatchdayEligibilityChecker {
    return this.eligibility instanceof DbMatchdayEligibilityChecker
      ? new DbMatchdayEligibilityChecker(tx)
      : this.eligibility;
  }

  async list(clubId: string, query: SquadSelectionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !SELECTION_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown selection status: ${query.status}`);
    }

    const { rows, total } = await this.selections.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(
      rows.map(toSquadSelection),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, selectionId: string) {
    const row = await this.selections.findById(clubId, selectionId);
    if (!row) {
      throw selectionNotFound(selectionId);
    }
    return toSquadSelection(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadSelectionInput,
    correlationId?: string,
  ) {
    // Eligibility evaluation and the insert run in ONE transaction
    // under a per-player advisory lock, so a restriction committed
    // by another module between the check and the write is either
    // seen by the check or blocked until this transaction commits.
    return withTransaction(this.db, async (tx) => {
      const players = new SquadPlayerRepository(tx);
      const selections = new SquadSelectionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      // Competition-scoped lock BEFORE the per-player lock: a
      // competition-rule update for this fixture's competition
      // serialises against this selection instead of racing it.
      const competition = await resolveEligibilityCompetition(tx, clubId, {
        fixtureId: input.fixtureId,
      });
      await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
      await acquireEligibilityLock(tx, clubId, input.playerId);

      const player = await players.findById(clubId, input.playerId);
      if (!player) {
        throw selectionPlayerNotFound(input.playerId);
      }
      if (player.status !== "active") {
        throw selectionPlayerUnavailable({
          playerId: player.id,
          status: player.status,
        });
      }

      if (input.selectionType !== undefined) {
        if (
          !SELECTION_TYPES.includes(input.selectionType as never)
        ) {
          throw invalidInput(
            `Unknown selection type: ${input.selectionType}`,
          );
        }
      }

      const result = await eligibility.evaluate(
        clubId,
        input.playerId,
        { fixtureId: input.fixtureId },
      );
      if (!result.eligible) {
        throw selectionPlayerUnavailable({
          playerId: input.playerId,
          blockers: result.blockers,
          warnings: result.warnings,
          unchecked: result.unchecked,
        });
      }

      const duplicate = await selections.findByFixtureAndPlayer(
        clubId,
        input.fixtureId,
        input.playerId,
      );
      if (duplicate) {
        throw selectionDuplicate({
          fixtureId: input.fixtureId,
          playerId: input.playerId,
        });
      }

      const selection = await selections.create({
        clubId,
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        selectionType: input.selectionType,
        eligibilitySnapshot: result,
      });

      await outbox.append(
        createSelectionEvent(
          "proposed",
          toSquadSelection(selection),
          domainEventMeta(
            clubId,
            actorId,
            "selection",
            selection.id,
            correlationId,
          ),
        ),
      );

      return toSquadSelection(selection);
    });
  }

  /** Only proposed selections may be edited. */
  async update(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    fields: UpdateSquadSelectionInput,
  ) {
    const existing = await this.selections.findById(
      clubId,
      selectionId,
    );
    if (!existing) {
      throw selectionNotFound(selectionId);
    }

    if (existing.status !== "proposed") {
      throw selectionInvalidStatus({
        reason: `Selection is ${existing.status}; only proposed selections can be edited`,
      });
    }

    if (fields.selectionType !== undefined) {
      if (
        !SELECTION_TYPES.includes(fields.selectionType as never)
      ) {
        throw invalidInput(
          `Unknown selection type: ${fields.selectionType}`,
        );
      }
    }

    const updated = await this.selections.update(
      clubId,
      selectionId,
      { selectionType: fields.selectionType },
    );
    if (!updated) {
      throw selectionNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createSelectionEvent(
        "updated",
        { selectionId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "selection", selectionId),
      ),
    );

    return toSquadSelection(updated);
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const selections = new SquadSelectionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      const existing = await selections.findById(clubId, selectionId);
      if (!existing) {
        throw selectionNotFound(selectionId);
      }
      if (existing.status !== "proposed") {
        throw selectionInvalidStatus({
          from: existing.status,
          to: "confirmed",
        });
      }

      // Re-check eligibility at approval time under the competition
      // then per-player lock: the player may have been injured,
      // suspended, had a registration rejected or a contract lapse
      // since proposal, and competition rules may have changed.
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
      // Final confirmation requires VERIFIED eligibility: a player
      // whose mandatory checks could not be completed (unchecked
      // sources, unresolved competition rules) must not be finally
      // selected even when nothing has blocked them yet.
      if (!result.canFinalize) {
        throw selectionPlayerUnavailable({
          selectionId,
          playerId: existing.player_id,
          blockers: result.blockers,
          warnings: result.warnings,
          unchecked: result.unchecked,
        });
      }

      if (
        !isValidTransition(
          SELECTION_STATUS_TRANSITIONS,
          existing.status,
          "confirmed",
        )
      ) {
        throw selectionInvalidStatus({
          from: existing.status,
          to: "confirmed",
        });
      }

      const updated = await selections.update(
        clubId,
        selectionId,
        { status: "confirmed", eligibilitySnapshot: result },
      );
      if (!updated) {
        throw selectionNotFound(selectionId);
      }

      await outbox.append(
        createSelectionEvent(
          "confirmed",
          toSquadSelection(updated),
          domainEventMeta(
            clubId,
            actorId,
            "selection",
            selectionId,
            correlationId,
          ),
        ),
      );

      return toSquadSelection(updated);
    });
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    const existing = await this.selections.findById(
      clubId,
      selectionId,
    );
    if (!existing) {
      throw selectionNotFound(selectionId);
    }
    if (existing.status !== "proposed") {
      throw selectionInvalidStatus({
        from: existing.status,
        to: "rejected",
      });
    }

    const updated = await this.selections.update(
      clubId,
      selectionId,
      { status: "rejected" },
    );
    if (!updated) {
      throw selectionNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createSelectionEvent(
        "rejected",
        toSquadSelection(updated),
        domainEventMeta(
          clubId,
          actorId,
          "selection",
          selectionId,
          correlationId,
        ),
      ),
    );

    return toSquadSelection(updated);
  }
}

export async function getSquadSelectionService(): Promise<SquadSelectionService> {
  return new SquadSelectionService(await getDatabaseClient());
}
