import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ItinerariesRepository,
  toItineraries,
} from "../repositories/itineraries.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  itinerariesNotFound,
  itinerariesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createItinerariesEvent, itinerariesEventNames } from "../events/index.ts";
import {
  ITINERARIES_STATUSES,
  ITINERARIES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ItinerariesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateItinerariesInput {
  tripId: string;
  title: string;
  items?: string;
}

export interface UpdateItinerariesInput {
  tripId?: string;
  title?: string;
  items?: string;
  status?: string;
}


export class ItinerariesService {
  private readonly repo: ItinerariesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ItinerariesRepository(db);
  }

  async list(clubId: string, query: ItinerariesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ITINERARIES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown itineraries status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toItineraries), total, page, limit);
  }

  async get(clubId: string, itinerariesId: string) {
    const row = await this.repo.findById(clubId, itinerariesId);
    if (!row) {
      throw itinerariesNotFound(itinerariesId);
    }
    return toItineraries(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateItinerariesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ItinerariesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        title: input.title,
        items: input.items,
      });

      await outbox.append(
        createItinerariesEvent(
          "created",
          toItineraries(row),
          domainEventMeta(clubId, actorId, "itineraries", row.id, correlationId),
        ),
      );
      return row;
    });

    return toItineraries(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    itinerariesId: string,
    fields: UpdateItinerariesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, itinerariesId);
    if (!existing) {
      throw itinerariesNotFound(itinerariesId);
    }

    if (fields.status !== undefined) {
      if (!ITINERARIES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown itineraries status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ITINERARIES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw itinerariesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ItinerariesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, itinerariesId, {
        tripId: fields.tripId,
        title: fields.title,
        items: fields.items,
        status: fields.status,
      });
      if (!row) {
        throw itinerariesNotFound(itinerariesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "itineraries",
        itinerariesId,
        correlationId,
      );
      const mapped = toItineraries(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createItinerariesEvent(
            fields.status as keyof typeof itinerariesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createItinerariesEvent(
          "updated",
          { itinerariesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toItineraries(updated);
  }

}

export async function getItinerariesService(): Promise<ItinerariesService> {
  return new ItinerariesService(await getDatabaseClient());
}
