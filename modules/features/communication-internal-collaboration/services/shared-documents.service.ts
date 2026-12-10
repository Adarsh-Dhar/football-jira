import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SharedDocumentsRepository,
  toSharedDocuments,
} from "../repositories/shared-documents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  sharedDocumentsNotFound,
  sharedDocumentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSharedDocumentsEvent, sharedDocumentsEventNames } from "../events/index.ts";
import {
  SHARED_DOCUMENTS_STATUSES,
  SHARED_DOCUMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SharedDocumentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSharedDocumentsInput {
  title: string;
  storageKey?: string;
  audience?: string;
}

export interface UpdateSharedDocumentsInput {
  title?: string;
  storageKey?: string;
  audience?: string;
  status?: string;
}


export class SharedDocumentsService {
  private readonly repo: SharedDocumentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SharedDocumentsRepository(db);
  }

  async list(clubId: string, query: SharedDocumentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SHARED_DOCUMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown shared-documents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSharedDocuments), total, page, limit);
  }

  async get(clubId: string, shared_documentsId: string) {
    const row = await this.repo.findById(clubId, shared_documentsId);
    if (!row) {
      throw sharedDocumentsNotFound(shared_documentsId);
    }
    return toSharedDocuments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSharedDocumentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SharedDocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        storageKey: input.storageKey,
        audience: input.audience,
      });

      await outbox.append(
        createSharedDocumentsEvent(
          "created",
          toSharedDocuments(row),
          domainEventMeta(clubId, actorId, "shared_documents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSharedDocuments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    shared_documentsId: string,
    fields: UpdateSharedDocumentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, shared_documentsId);
    if (!existing) {
      throw sharedDocumentsNotFound(shared_documentsId);
    }

    if (fields.status !== undefined) {
      if (!SHARED_DOCUMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown shared-documents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SHARED_DOCUMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw sharedDocumentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SharedDocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, shared_documentsId, {
        title: fields.title,
        storageKey: fields.storageKey,
        audience: fields.audience,
        status: fields.status,
      });
      if (!row) {
        throw sharedDocumentsNotFound(shared_documentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "shared_documents",
        shared_documentsId,
        correlationId,
      );
      const mapped = toSharedDocuments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSharedDocumentsEvent(
            fields.status as keyof typeof sharedDocumentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSharedDocumentsEvent(
          "updated",
          { shared_documentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSharedDocuments(updated);
  }

}

export async function getSharedDocumentsService(): Promise<SharedDocumentsService> {
  return new SharedDocumentsService(await getDatabaseClient());
}
