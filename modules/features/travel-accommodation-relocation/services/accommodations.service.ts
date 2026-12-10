import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AccommodationsRepository,
  toAccommodations,
} from "../repositories/accommodations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accommodationsNotFound,
  accommodationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAccommodationsEvent, accommodationsEventNames } from "../events/index.ts";
import {
  ACCOMMODATIONS_STATUSES,
  ACCOMMODATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AccommodationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAccommodationsInput {
  name: string;
  accommodationType: string;
  address?: string;
  city?: string;
}

export interface UpdateAccommodationsInput {
  name?: string;
  accommodationType?: string;
  address?: string;
  city?: string;
  status?: string;
}


export class AccommodationsService {
  private readonly repo: AccommodationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AccommodationsRepository(db);
  }

  async list(clubId: string, query: AccommodationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ACCOMMODATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown accommodations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAccommodations), total, page, limit);
  }

  async get(clubId: string, accommodationsId: string) {
    const row = await this.repo.findById(clubId, accommodationsId);
    if (!row) {
      throw accommodationsNotFound(accommodationsId);
    }
    return toAccommodations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAccommodationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AccommodationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        accommodationType: input.accommodationType,
        address: input.address,
        city: input.city,
      });

      await outbox.append(
        createAccommodationsEvent(
          "created",
          toAccommodations(row),
          domainEventMeta(clubId, actorId, "accommodations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAccommodations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    accommodationsId: string,
    fields: UpdateAccommodationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, accommodationsId);
    if (!existing) {
      throw accommodationsNotFound(accommodationsId);
    }

    if (fields.status !== undefined) {
      if (!ACCOMMODATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown accommodations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ACCOMMODATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw accommodationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AccommodationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, accommodationsId, {
        name: fields.name,
        accommodationType: fields.accommodationType,
        address: fields.address,
        city: fields.city,
        status: fields.status,
      });
      if (!row) {
        throw accommodationsNotFound(accommodationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "accommodations",
        accommodationsId,
        correlationId,
      );
      const mapped = toAccommodations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAccommodationsEvent(
            fields.status as keyof typeof accommodationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAccommodationsEvent(
          "updated",
          { accommodationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAccommodations(updated);
  }

}

export async function getAccommodationsService(): Promise<AccommodationsService> {
  return new AccommodationsService(await getDatabaseClient());
}
