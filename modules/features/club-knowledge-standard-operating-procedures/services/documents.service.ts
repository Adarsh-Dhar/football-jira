import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DocumentsRepository,
  toDocuments,
} from "../repositories/documents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  documentsNotFound,
  documentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDocumentsEvent, documentsEventNames } from "../events/index.ts";
import {
  DOCUMENTS_STATUSES,
  DOCUMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DocumentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDocumentsInput {
  title: string;
  docType: string;
  ownerId?: string;
  summary?: string;
}

export interface UpdateDocumentsInput {
  title?: string;
  docType?: string;
  ownerId?: string;
  summary?: string;
  status?: string;
}


export class DocumentsService {
  private readonly repo: DocumentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DocumentsRepository(db);
  }

  async list(clubId: string, query: DocumentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DOCUMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown documents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDocuments), total, page, limit);
  }

  async get(clubId: string, documentsId: string) {
    const row = await this.repo.findById(clubId, documentsId);
    if (!row) {
      throw documentsNotFound(documentsId);
    }
    return toDocuments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDocumentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        docType: input.docType,
        ownerId: input.ownerId,
        summary: input.summary,
      });

      await outbox.append(
        createDocumentsEvent(
          "created",
          toDocuments(row),
          domainEventMeta(clubId, actorId, "documents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDocuments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    documentsId: string,
    fields: UpdateDocumentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, documentsId);
    if (!existing) {
      throw documentsNotFound(documentsId);
    }

    if (fields.status !== undefined) {
      if (!DOCUMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown documents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DOCUMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw documentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, documentsId, {
        title: fields.title,
        docType: fields.docType,
        ownerId: fields.ownerId,
        summary: fields.summary,
        status: fields.status,
      });
      if (!row) {
        throw documentsNotFound(documentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "documents",
        documentsId,
        correlationId,
      );
      const mapped = toDocuments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDocumentsEvent(
            fields.status as keyof typeof documentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDocumentsEvent(
          "updated",
          { documentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDocuments(updated);
  }
  /** approve -> published */
  async approve(
    clubId: string,
    actorId: string | undefined,
    documentsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      documentsId,
      "published",
      correlationId,
    );
  }
  /** reject -> published */
  async reject(
    clubId: string,
    actorId: string | undefined,
    documentsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      documentsId,
      "published",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    documentsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, documentsId);
    if (!existing) {
      throw documentsNotFound(documentsId);
    }
    if (
      !isValidTransition(
        DOCUMENTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw documentsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, documentsId, {
        status: targetStatus,
      });
      if (!row) {
        throw documentsNotFound(documentsId);
      }

      await outbox.append(
        createDocumentsEvent(
          targetStatus as keyof typeof documentsEventNames,
          toDocuments(row),
          domainEventMeta(
            clubId,
            actorId,
            "documents",
            documentsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toDocuments(updated);
  }

}

export async function getDocumentsService(): Promise<DocumentsService> {
  return new DocumentsService(await getDatabaseClient());
}
