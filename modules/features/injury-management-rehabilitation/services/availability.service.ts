import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AvailabilityRepository,
  toAvailability,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  availabilityInvalidStatus,
  availabilityInvalidTransition,
  availabilityNotFound,
  invalidInput
} from "../errors/index.ts";
import { createAvailabilityEvent } from "../events/index.ts";
import {
  AVAILABILITY_RECORD_STATUSES,
  AVAILABILITY_STATUSES,
  AVAILABILITY_STATUS_TRANSITIONS,
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface AvailabilityListQuery {
  status?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateAvailabilityInput {
  playerId: string;
  availabilityStatus: string;
  effectiveFrom?: string | null;
  expectedReturnOn?: string | null;
}

export interface UpdateAvailabilityInput {
  playerId?: string | null;
  availabilityStatus?: string | null;
  effectiveFrom?: string | null;
  expectedReturnOn?: string | null;
  status?: string | null;
}

export class AvailabilityService {
  private readonly availabilities: AvailabilityRepository;
  constructor(private readonly db: SqlClient) {
    this.availabilities = new AvailabilityRepository(db);
  }

  async list(clubId: string, query: AvailabilityListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !AVAILABILITY_RECORD_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown availability status: ${query.status}`);
    }
    const { rows, total } = await this.availabilities.list(clubId, {
      status: query.status, playerId: query.playerId, page, limit,
    });

    return paginatedResult(rows.map(toAvailability), total, page, limit);
  }

  async get(clubId: string, availabilityId: string) {
    const row = await this.availabilities.findById(clubId, availabilityId);
    if (!row) {
      throw availabilityNotFound(availabilityId);
    }
    return toAvailability(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAvailabilityInput,
    correlationId?: string,
  ) {
    if (!AVAILABILITY_STATUSES.includes(input.availabilityStatus as never)) {
      throw availabilityInvalidStatus({ availabilityStatus: input.availabilityStatus });
    }
    // Supersede + insert + outbox share one transaction under the
    // per-player eligibility lock.
    return withTransaction(this.db, async (tx) => {
      const availabilities = new AvailabilityRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [input.playerId]);

      await availabilities.supersedeCurrentForPlayer(clubId, input.playerId);
      const availability = await availabilities.create({
        clubId,
        playerId: input.playerId,
        availabilityStatus: input.availabilityStatus,
        effectiveFrom: input.effectiveFrom,
        expectedReturnOn: input.expectedReturnOn
      });

      const meta = domainEventMeta(clubId, actorId, "availability", availability.id, correlationId);
      await outbox.append(
        createAvailabilityEvent("created", toAvailability(availability), meta),
      );
      await outbox.append(
        createAvailabilityEvent("changed", toAvailability(availability), meta),
      );
      return toAvailability(availability);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    availabilityId: string,
    fields: UpdateAvailabilityInput,
    correlationId?: string,
  ) {
    const existing = await this.availabilities.findById(clubId, availabilityId);
    if (!existing) {
      throw availabilityNotFound(availabilityId);
    }

    if (fields.availabilityStatus !== undefined && fields.availabilityStatus !== null &&
        !AVAILABILITY_STATUSES.includes(fields.availabilityStatus as never)) {
      throw availabilityInvalidStatus({ availabilityStatus: fields.availabilityStatus });
    }
    const currentTransitions = AVAILABILITY_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw availabilityInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!AVAILABILITY_RECORD_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown availability status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = AVAILABILITY_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw availabilityInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    return withTransaction(this.db, async (tx) => {
      const availabilities = new AvailabilityRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);

      const updated = await availabilities.update(clubId, availabilityId, {
        playerId: fields.playerId,
        availabilityStatus: fields.availabilityStatus,
        effectiveFrom: fields.effectiveFrom,
        expectedReturnOn: fields.expectedReturnOn,
        status: fields.status
      });
      if (!updated) {
        throw availabilityNotFound(availabilityId);
      }

      const meta = domainEventMeta(clubId, actorId, "availability", availabilityId, correlationId);
      const changedAvailability =
        fields.availabilityStatus !== undefined &&
        fields.availabilityStatus !== existing.availability_status;

      if (fields.status === "superseded" && existing.status !== "superseded") {
        await outbox.append(
          createAvailabilityEvent("superseded", toAvailability(updated), meta),
        );
      } else if (changedAvailability) {
        await outbox.append(
          createAvailabilityEvent("changed", toAvailability(updated), meta),
        );
        await outbox.append(
          createAvailabilityEvent("updated", { availabilityId, changes: Object.keys(fields) }, meta),
        );
      } else {
        await outbox.append(
          createAvailabilityEvent("updated", { availabilityId, changes: Object.keys(fields) }, meta),
        );
      }

      return toAvailability(updated);
    });
  }

}

export async function getAvailabilityService(): Promise<AvailabilityService> {
  return new AvailabilityService(await getDatabaseClient());
}
