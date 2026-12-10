import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TravellerManifestRepository,
  toTravellerManifest,
} from "../repositories/traveller-manifest.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  travellerManifestNotFound,
  travellerManifestInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTravellerManifestEvent, travellerManifestEventNames } from "../events/index.ts";
import {
  TRAVELLER_MANIFEST_STATUSES,
  TRAVELLER_MANIFEST_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TravellerManifestListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTravellerManifestInput {
  tripId: string;
  personId: string;
  personType?: string;
}

export interface UpdateTravellerManifestInput {
  tripId?: string;
  personId?: string;
  personType?: string;
  status?: string;
}


export class TravellerManifestService {
  private readonly repo: TravellerManifestRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TravellerManifestRepository(db);
  }

  async list(clubId: string, query: TravellerManifestListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRAVELLER_MANIFEST_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown traveller-manifest status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTravellerManifest), total, page, limit);
  }

  async get(clubId: string, traveller_manifestId: string) {
    const row = await this.repo.findById(clubId, traveller_manifestId);
    if (!row) {
      throw travellerManifestNotFound(traveller_manifestId);
    }
    return toTravellerManifest(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTravellerManifestInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TravellerManifestRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        personId: input.personId,
        personType: input.personType,
      });

      await outbox.append(
        createTravellerManifestEvent(
          "created",
          toTravellerManifest(row),
          domainEventMeta(clubId, actorId, "traveller_manifest", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTravellerManifest(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    traveller_manifestId: string,
    fields: UpdateTravellerManifestInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, traveller_manifestId);
    if (!existing) {
      throw travellerManifestNotFound(traveller_manifestId);
    }

    if (fields.status !== undefined) {
      if (!TRAVELLER_MANIFEST_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown traveller-manifest status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRAVELLER_MANIFEST_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw travellerManifestInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TravellerManifestRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, traveller_manifestId, {
        tripId: fields.tripId,
        personId: fields.personId,
        personType: fields.personType,
        status: fields.status,
      });
      if (!row) {
        throw travellerManifestNotFound(traveller_manifestId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "traveller_manifest",
        traveller_manifestId,
        correlationId,
      );
      const mapped = toTravellerManifest(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTravellerManifestEvent(
            fields.status as keyof typeof travellerManifestEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTravellerManifestEvent(
          "updated",
          { traveller_manifestId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTravellerManifest(updated);
  }

}

export async function getTravellerManifestService(): Promise<TravellerManifestService> {
  return new TravellerManifestService(await getDatabaseClient());
}
