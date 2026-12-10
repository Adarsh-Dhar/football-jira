import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FamilyTravelRepository,
  toFamilyTravel,
} from "../repositories/family-travel.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  familyTravelNotFound,
  familyTravelInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFamilyTravelEvent, familyTravelEventNames } from "../events/index.ts";
import {
  FAMILY_TRAVEL_STATUSES,
  FAMILY_TRAVEL_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface FamilyTravelListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFamilyTravelInput {
  personId: string;
  familyMemberName: string;
  tripId?: string;
}

export interface UpdateFamilyTravelInput {
  personId?: string;
  familyMemberName?: string;
  tripId?: string;
  status?: string;
}


export class FamilyTravelService {
  private readonly repo: FamilyTravelRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FamilyTravelRepository(db);
  }

  async list(clubId: string, query: FamilyTravelListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FAMILY_TRAVEL_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown family-travel status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFamilyTravel), total, page, limit);
  }

  async get(clubId: string, family_travelId: string) {
    const row = await this.repo.findById(clubId, family_travelId);
    if (!row) {
      throw familyTravelNotFound(family_travelId);
    }
    return toFamilyTravel(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFamilyTravelInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FamilyTravelRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        personId: input.personId,
        familyMemberName: input.familyMemberName,
        tripId: input.tripId,
      });

      await outbox.append(
        createFamilyTravelEvent(
          "created",
          toFamilyTravel(row),
          domainEventMeta(clubId, actorId, "family_travel", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFamilyTravel(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    family_travelId: string,
    fields: UpdateFamilyTravelInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, family_travelId);
    if (!existing) {
      throw familyTravelNotFound(family_travelId);
    }

    if (fields.status !== undefined) {
      if (!FAMILY_TRAVEL_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown family-travel status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          FAMILY_TRAVEL_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw familyTravelInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FamilyTravelRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, family_travelId, {
        personId: fields.personId,
        familyMemberName: fields.familyMemberName,
        tripId: fields.tripId,
        status: fields.status,
      });
      if (!row) {
        throw familyTravelNotFound(family_travelId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "family_travel",
        family_travelId,
        correlationId,
      );
      const mapped = toFamilyTravel(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createFamilyTravelEvent(
            fields.status as keyof typeof familyTravelEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createFamilyTravelEvent(
          "updated",
          { family_travelId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFamilyTravel(updated);
  }

}

export async function getFamilyTravelService(): Promise<FamilyTravelService> {
  return new FamilyTravelService(await getDatabaseClient());
}
