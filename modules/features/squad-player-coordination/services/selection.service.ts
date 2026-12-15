import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadSelectionRepository,
  toSquadSelection,
} from "../repositories/selection.repository.ts";
import { SquadPlayerRepository } from "../repositories/player.repository.ts";
import { SquadAvailabilityRepository } from "../repositories/availability.repository.ts";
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
  SELECTION_STATUSES,
  SELECTION_STATUS_TRANSITIONS,
  SELECTION_TYPES,
  UNSELECTABLE_AVAILABILITY,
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
  private readonly availability: SquadAvailabilityRepository;

  constructor(private readonly db: SqlClient) {
    this.selections = new SquadSelectionRepository(db);
    this.players = new SquadPlayerRepository(db);
    this.availability = new SquadAvailabilityRepository(db);
  }

  /**
   * Selection constraints: the player's current authorised
   * availability (fed by injury, suspension/eligibility and
   * contracts events) must not be 'unavailable'. 'restricted'
   * signals are allowed but surfaced on the selection payload.
   */
  private async selectionBlockReason(
    clubId: string,
    playerId: string,
  ): Promise<string | null> {
    // Combine every source's current record: any single blocking
    // restriction (injury OR suspension OR contracts) blocks.
    const current = await this.availability.listCurrentForPlayer(
      clubId,
      playerId,
    );
    const blocking = current.find((row) =>
      UNSELECTABLE_AVAILABILITY.includes(
        row.availability_status as never,
      ),
    );
    if (blocking) {
      return blocking.availability_status;
    }
    return null;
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
    const player = await this.players.findById(clubId, input.playerId);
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

    const blocked = await this.selectionBlockReason(
      clubId,
      input.playerId,
    );
    if (blocked) {
      throw selectionPlayerUnavailable({
        playerId: input.playerId,
        availabilityStatus: blocked,
      });
    }

    const duplicate = await this.selections.findByFixtureAndPlayer(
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

    const selection = await this.selections.create({
      clubId,
      fixtureId: input.fixtureId,
      playerId: input.playerId,
      selectionType: input.selectionType,
    });

    await new EventOutboxWriter(this.db).append(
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
        to: "confirmed",
      });
    }

    // Re-check availability at approval time: the player may
    // have become unavailable since the selection was proposed.
    const blocked = await this.selectionBlockReason(
      clubId,
      existing.player_id,
    );
    if (blocked) {
      throw selectionPlayerUnavailable({
        selectionId,
        playerId: existing.player_id,
        availabilityStatus: blocked,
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

    const updated = await this.selections.update(
      clubId,
      selectionId,
      { status: "confirmed" },
    );
    if (!updated) {
      throw selectionNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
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
