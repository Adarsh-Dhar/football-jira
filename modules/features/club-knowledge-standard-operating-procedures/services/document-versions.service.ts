import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DocumentVersionsRepository,
  toDocumentVersions,
} from "../repositories/document-versions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  documentVersionsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDocumentVersionsEvent, documentVersionsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface DocumentVersionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDocumentVersionsInput {
  documentId: string;
  versionLabel: string;
  contentRef?: string;
  changeNote?: string;
}

export interface UpdateDocumentVersionsInput {
  documentId?: string;
  versionLabel?: string;
  contentRef?: string;
  changeNote?: string;
}


export class DocumentVersionsService {
  private readonly repo: DocumentVersionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DocumentVersionsRepository(db);
  }

  async list(clubId: string, query: DocumentVersionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toDocumentVersions), total, page, limit);
  }

  async get(clubId: string, document_versionsId: string) {
    const row = await this.repo.findById(clubId, document_versionsId);
    if (!row) {
      throw documentVersionsNotFound(document_versionsId);
    }
    return toDocumentVersions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDocumentVersionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentVersionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        documentId: input.documentId,
        versionLabel: input.versionLabel,
        contentRef: input.contentRef,
        changeNote: input.changeNote,
      });

      await outbox.append(
        createDocumentVersionsEvent(
          "created",
          toDocumentVersions(row),
          domainEventMeta(clubId, actorId, "document_versions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDocumentVersions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    document_versionsId: string,
    fields: UpdateDocumentVersionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, document_versionsId);
    if (!existing) {
      throw documentVersionsNotFound(document_versionsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DocumentVersionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, document_versionsId, {
        documentId: fields.documentId,
        versionLabel: fields.versionLabel,
        contentRef: fields.contentRef,
        changeNote: fields.changeNote,
      });
      if (!row) {
        throw documentVersionsNotFound(document_versionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "document_versions",
        document_versionsId,
        correlationId,
      );
      const mapped = toDocumentVersions(row);



      await outbox.append(
        createDocumentVersionsEvent(
          "updated",
          { document_versionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDocumentVersions(updated);
  }

}

export async function getDocumentVersionsService(): Promise<DocumentVersionsService> {
  return new DocumentVersionsService(await getDatabaseClient());
}
