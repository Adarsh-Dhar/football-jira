import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FacilitiesRepository,
  toFacilities,
} from "../repositories/facilities.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  facilitiesNotFound,
  facilitiesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFacilitiesEvent, facilitiesEventNames } from "../events/index.ts";
import {
  FACILITIES_STATUSES,
  FACILITIES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface FacilitiesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFacilitiesInput {
  name: string;
  facilityType: string;
  location?: string;
}

export interface UpdateFacilitiesInput {
  name?: string;
  facilityType?: string;
  location?: string;
  status?: string;
}


export class FacilitiesService {
  private readonly repo: FacilitiesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FacilitiesRepository(db);
  }

  async list(clubId: string, query: FacilitiesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FACILITIES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown facilities status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFacilities), total, page, limit);
  }

  async get(clubId: string, facilitiesId: string) {
    const row = await this.repo.findById(clubId, facilitiesId);
    if (!row) {
      throw facilitiesNotFound(facilitiesId);
    }
    return toFacilities(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFacilitiesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FacilitiesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        facilityType: input.facilityType,
        location: input.location,
      });

      await outbox.append(
        createFacilitiesEvent(
          "created",
          toFacilities(row),
          domainEventMeta(clubId, actorId, "facilities", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFacilities(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    facilitiesId: string,
    fields: UpdateFacilitiesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, facilitiesId);
    if (!existing) {
      throw facilitiesNotFound(facilitiesId);
    }

    if (fields.status !== undefined) {
      if (!FACILITIES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown facilities status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          FACILITIES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw facilitiesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FacilitiesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, facilitiesId, {
        name: fields.name,
        facilityType: fields.facilityType,
        location: fields.location,
        status: fields.status,
      });
      if (!row) {
        throw facilitiesNotFound(facilitiesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "facilities",
        facilitiesId,
        correlationId,
      );
      const mapped = toFacilities(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createFacilitiesEvent(
            fields.status as keyof typeof facilitiesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createFacilitiesEvent(
          "updated",
          { facilitiesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFacilities(updated);
  }

}

export async function getFacilitiesService(): Promise<FacilitiesService> {
  return new FacilitiesService(await getDatabaseClient());
}
