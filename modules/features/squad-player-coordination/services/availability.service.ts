import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadAvailabilityRepository,
  toSquadAvailability,
} from "../repositories/availability.repository.ts";
import { SquadPlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  availabilityNotFound,
  availabilityInvalidStatus,
  availabilitySuperseded,
  availabilityPlayerNotFound,
  invalidInput,
} from "../errors/index.ts";
import { createAvailabilityEvent } from "../events/index.ts";
import {
  AVAILABILITY_RECORD_STATUSES,
  AVAILABILITY_STATUSES,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
  todayIso,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface SquadAvailabilityListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSquadAvailabilityInput {
  playerId: string;
  availabilityStatus: string;
  sourceModule: string;
  effectiveFrom?: string;
}

export interface UpdateSquadAvailabilityInput {
  availabilityStatus?: string;
  sourceModule?: string;
  effectiveFrom?: string;
  status?: string;
}

/** Record-level transitions: current -> superseded only. */
const RECORD_TRANSITIONS: Record<string, readonly string[]> = {
  current: ["superseded"],
  superseded: [],
};

export class SquadAvailabilityService {
  private readonly availability: SquadAvailabilityRepository;
  private readonly players: SquadPlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.availability = new SquadAvailabilityRepository(db);
    this.players = new SquadPlayerRepository(db);
  }

  private assertAvailabilityStatus(status: string) {
    if (
      !AVAILABILITY_STATUSES.includes(status as never)
    ) {
      throw invalidInput(`Unknown availability status: ${status}`);
    }
  }

  async list(clubId: string, query: SquadAvailabilityListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !AVAILABILITY_RECORD_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(
        `Unknown availability record status: ${query.status}`,
      );
    }

    const { rows, total } = await this.availability.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(
      rows.map(toSquadAvailability),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, availabilityId: string) {
    const row = await this.availability.findById(clubId, availabilityId);
    if (!row) {
      throw availabilityNotFound(availabilityId);
    }
    return toSquadAvailability(row);
  }

  /**
   * Records a new authorised availability signal for a player.
   * Only the same source module's previous 'current' record is
   * superseded, so each source keeps exactly one current row and
   * independent restrictions (injury, suspension, ...) never
   * overwrite one another. Consumers combine all current rows.
   */
  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadAvailabilityInput,
    correlationId?: string,
  ) {
    this.assertAvailabilityStatus(input.availabilityStatus);

    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw availabilityPlayerNotFound(input.playerId);
    }

    // Supersede + insert + outbox run in ONE transaction under the
    // per-player eligibility lock, so a selection writer can never
    // observe a half-updated availability state.
    return withTransaction(this.db, async (tx) => {
      const availability = new SquadAvailabilityRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [input.playerId]);

      const previous =
        await availability.findCurrentForPlayerSource(
          clubId,
          input.playerId,
          input.sourceModule,
        );

      // Supersede BEFORE inserting: superseding afterwards would also
      // supersede the record that was just created.
      if (previous) {
        await availability.supersedeCurrentForPlayerSource(
          clubId,
          input.playerId,
          input.sourceModule,
        );
      }

      const record = await availability.create({
        clubId,
        playerId: input.playerId,
        availabilityStatus: input.availabilityStatus,
        sourceModule: input.sourceModule,
        effectiveFrom: input.effectiveFrom ?? todayIso(),
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        "availability",
        record.id,
        correlationId,
      );

      if (previous) {
        await outbox.append(
          createAvailabilityEvent(
            "superseded",
            {
              availabilityId: previous.id,
              playerId: input.playerId,
              supersededBy: record.id,
            },
            {
              ...meta,
              aggregateId: previous.id,
            },
          ),
        );
      }

      await outbox.append(
        createAvailabilityEvent(
          "recorded",
          toSquadAvailability(record),
          meta,
        ),
      );

      return toSquadAvailability(record);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    availabilityId: string,
    fields: UpdateSquadAvailabilityInput,
    correlationId?: string,
  ) {
    const existing = await this.availability.findById(
      clubId,
      availabilityId,
    );
    if (!existing) {
      throw availabilityNotFound(availabilityId);
    }

    if (existing.status === "superseded") {
      throw availabilitySuperseded({ availabilityId });
    }

    if (fields.availabilityStatus !== undefined) {
      this.assertAvailabilityStatus(fields.availabilityStatus);
    }

    if (fields.status !== undefined) {
      if (
        !AVAILABILITY_RECORD_STATUSES.includes(fields.status as never)
      ) {
        throw invalidInput(
          `Unknown availability record status: ${fields.status}`,
        );
      }
      if (
        fields.status !== existing.status &&
        !isValidTransition(
          RECORD_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw availabilityInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    return withTransaction(this.db, async (tx) => {
      const availability = new SquadAvailabilityRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);

      const updated = await availability.update(
        clubId,
        availabilityId,
        {
          availabilityStatus: fields.availabilityStatus,
          sourceModule: fields.sourceModule,
          effectiveFrom: fields.effectiveFrom,
          status: fields.status,
        },
      );
      if (!updated) {
        throw availabilityNotFound(availabilityId);
      }

      await outbox.append(
        createAvailabilityEvent(
          "updated",
          { availabilityId, changes: Object.keys(fields) },
          domainEventMeta(
            clubId,
            actorId,
            "availability",
            availabilityId,
            correlationId,
          ),
        ),
      );

      return toSquadAvailability(updated);
    });
  }
}

export async function getSquadAvailabilityService(): Promise<SquadAvailabilityService> {
  return new SquadAvailabilityService(await getDatabaseClient());
}
