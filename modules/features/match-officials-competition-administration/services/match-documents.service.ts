import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchDocumentsRepository,
  toMatchDocuments,
} from "../repositories/match-documents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  matchDocumentsNotFound,
  matchDocumentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchDocumentsEvent, matchDocumentsEventNames } from "../events/index.ts";
import {
  MATCH_DOCUMENTS_STATUSES,
  MATCH_DOCUMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchDocumentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMatchDocumentsInput {
  fixtureId?: string;
  docType: string;
  fileRef?: string;
}

export interface UpdateMatchDocumentsInput {
  fixtureId?: string;
  docType?: string;
  fileRef?: string;
  status?: string;
}


export class MatchDocumentsService {
  private readonly repo: MatchDocumentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MatchDocumentsRepository(db);
  }

  async list(clubId: string, query: MatchDocumentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCH_DOCUMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown match-documents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchDocuments), total, page, limit);
  }

  async get(clubId: string, match_documentsId: string) {
    const row = await this.repo.findById(clubId, match_documentsId);
    if (!row) {
      throw matchDocumentsNotFound(match_documentsId);
    }
    return toMatchDocuments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchDocumentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MatchDocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        docType: input.docType,
        fileRef: input.fileRef,
      });

      await outbox.append(
        createMatchDocumentsEvent(
          "created",
          toMatchDocuments(row),
          domainEventMeta(clubId, actorId, "match_documents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMatchDocuments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    match_documentsId: string,
    fields: UpdateMatchDocumentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, match_documentsId);
    if (!existing) {
      throw matchDocumentsNotFound(match_documentsId);
    }

    if (fields.status !== undefined) {
      if (!MATCH_DOCUMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown match-documents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MATCH_DOCUMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw matchDocumentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MatchDocumentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, match_documentsId, {
        fixtureId: fields.fixtureId,
        docType: fields.docType,
        fileRef: fields.fileRef,
        status: fields.status,
      });
      if (!row) {
        throw matchDocumentsNotFound(match_documentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "match_documents",
        match_documentsId,
        correlationId,
      );
      const mapped = toMatchDocuments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMatchDocumentsEvent(
            fields.status as keyof typeof matchDocumentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMatchDocumentsEvent(
          "updated",
          { match_documentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMatchDocuments(updated);
  }

}

export async function getMatchDocumentsService(): Promise<MatchDocumentsService> {
  return new MatchDocumentsService(await getDatabaseClient());
}
