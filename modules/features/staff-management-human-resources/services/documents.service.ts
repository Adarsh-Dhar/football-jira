import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DocumentsRepository,
  toDocuments,
} from "../repositories/documents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  documentsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDocumentsEvent, documentsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface DocumentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDocumentsInput {
  staffId: string;
  docType: string;
  fileRef?: string;
}

export interface UpdateDocumentsInput {
  staffId?: string;
  docType?: string;
  fileRef?: string;
}


export class DocumentsService {
  private readonly repo: DocumentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DocumentsRepository(db);
  }

  async list(clubId: string, query: DocumentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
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
        staffId: input.staffId,
        docType: input.docType,
        fileRef: input.fileRef,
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



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, documentsId, {
        staffId: fields.staffId,
        docType: fields.docType,
        fileRef: fields.fileRef,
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

}

export async function getDocumentsService(): Promise<DocumentsService> {
  return new DocumentsService(await getDatabaseClient());
}
