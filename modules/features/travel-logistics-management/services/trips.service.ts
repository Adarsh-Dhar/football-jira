import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TripsRepository,
  toTrips,
} from "../repositories/trips.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  tripsNotFound,
  tripsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTripsEvent, tripsEventNames } from "../events/index.ts";
import {
  TRIPS_STATUSES,
  TRIPS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TripsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTripsInput {
  title: string;
  tripType: string;
  departsAt: string;
  returnsAt?: string;
  destination?: string;
  fixtureId?: string | null;
}

export interface UpdateTripsInput {
  title?: string;
  tripType?: string;
  departsAt?: string;
  returnsAt?: string;
  destination?: string;
  fixtureId?: string | null;
  status?: string;
}


export class TripsService {
  private readonly repo: TripsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TripsRepository(db);
  }

  async list(clubId: string, query: TripsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRIPS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown trips status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrips), total, page, limit);
  }

  async get(clubId: string, tripsId: string) {
    const row = await this.repo.findById(clubId, tripsId);
    if (!row) {
      throw tripsNotFound(tripsId);
    }
    return toTrips(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTripsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TripsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        tripType: input.tripType,
        departsAt: input.departsAt,
        returnsAt: input.returnsAt,
        destination: input.destination,
        fixtureId: input.fixtureId ?? null,
      });

      await outbox.append(
        createTripsEvent(
          "created",
          toTrips(row),
          domainEventMeta(clubId, actorId, "trips", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTrips(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    tripsId: string,
    fields: UpdateTripsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, tripsId);
    if (!existing) {
      throw tripsNotFound(tripsId);
    }

    if (fields.status !== undefined) {
      if (!TRIPS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown trips status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRIPS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw tripsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TripsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, tripsId, {
        title: fields.title,
        tripType: fields.tripType,
        departsAt: fields.departsAt,
        returnsAt: fields.returnsAt,
        destination: fields.destination,
        fixtureId: fields.fixtureId,
        status: fields.status,
      });
      if (!row) {
        throw tripsNotFound(tripsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "trips",
        tripsId,
        correlationId,
      );
      const mapped = toTrips(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTripsEvent(
            fields.status as keyof typeof tripsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTripsEvent(
          "updated",
          { tripsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTrips(updated);
  }

}

export async function getTripsService(): Promise<TripsService> {
  return new TripsService(await getDatabaseClient());
}
