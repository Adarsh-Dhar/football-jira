import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TravelDocumentsRepository,
  toTravelDocuments,
} from "../repositories/travel-documents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  travelDocumentsNotFound,
  travelDocumentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTravelDocumentsEvent, travelDocumentsEventNames } from "../events/index.ts";
import {
  TRAVEL_DOCUMENTS_STATUSES,
  TRAVEL_DOCUMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TravelDocumentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTravelDocumentsInput {
  tripId: string;
  personId: string;
  docType: string;
  expiresOn?: string;
}

export interface UpdateTravelDocumentsInput {
  tripId?: string;
  personId?: string;
  docType?: string;
  expiresOn?: string;
  status?: string;
}


export class TravelDocumentsService {
  private readonly repo: TravelDocumentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TravelDocumentsRepository(db);
  }

  async list(clubId: string, query: TravelDocumentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRAVEL_DOCUMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown travel-documents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTravelDocuments), total, page, limit);
  }

  async get(clubId: string, travel_documentsId: string) {
    const row = await this.repo.findById(clubId, travel_documentsId);
    if (!row) {
      throw travelDocumentsNotFound(travel_documentsId);
    }
    return toTravelDocuments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTravelDocumentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TravelDocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        personId: input.personId,
        docType: input.docType,
        expiresOn: input.expiresOn,
      });

      await outbox.append(
        createTravelDocumentsEvent(
          "created",
          toTravelDocuments(row),
          domainEventMeta(clubId, actorId, "travel_documents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTravelDocuments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    travel_documentsId: string,
    fields: UpdateTravelDocumentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, travel_documentsId);
    if (!existing) {
      throw travelDocumentsNotFound(travel_documentsId);
    }

    if (fields.status !== undefined) {
      if (!TRAVEL_DOCUMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown travel-documents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRAVEL_DOCUMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw travelDocumentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TravelDocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, travel_documentsId, {
        tripId: fields.tripId,
        personId: fields.personId,
        docType: fields.docType,
        expiresOn: fields.expiresOn,
        status: fields.status,
      });
      if (!row) {
        throw travelDocumentsNotFound(travel_documentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "travel_documents",
        travel_documentsId,
        correlationId,
      );
      const mapped = toTravelDocuments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTravelDocumentsEvent(
            fields.status as keyof typeof travelDocumentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTravelDocumentsEvent(
          "updated",
          { travel_documentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTravelDocuments(updated);
  }

}

export async function getTravelDocumentsService(): Promise<TravelDocumentsService> {
  return new TravelDocumentsService(await getDatabaseClient());
}
