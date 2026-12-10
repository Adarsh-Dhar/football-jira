import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AcknowledgementsRepository,
  toAcknowledgements,
} from "../repositories/acknowledgements.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  acknowledgementsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAcknowledgementsEvent, acknowledgementsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface AcknowledgementsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAcknowledgementsInput {
  documentId: string;
  personId: string;
  acknowledgedAt?: string;
}

export interface UpdateAcknowledgementsInput {
  documentId?: string;
  personId?: string;
  acknowledgedAt?: string;
}


export class AcknowledgementsService {
  private readonly repo: AcknowledgementsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AcknowledgementsRepository(db);
  }

  async list(clubId: string, query: AcknowledgementsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toAcknowledgements), total, page, limit);
  }

  async get(clubId: string, acknowledgementsId: string) {
    const row = await this.repo.findById(clubId, acknowledgementsId);
    if (!row) {
      throw acknowledgementsNotFound(acknowledgementsId);
    }
    return toAcknowledgements(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAcknowledgementsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AcknowledgementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        documentId: input.documentId,
        personId: input.personId,
        acknowledgedAt: input.acknowledgedAt,
      });

      await outbox.append(
        createAcknowledgementsEvent(
          "created",
          toAcknowledgements(row),
          domainEventMeta(clubId, actorId, "acknowledgements", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAcknowledgements(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    acknowledgementsId: string,
    fields: UpdateAcknowledgementsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, acknowledgementsId);
    if (!existing) {
      throw acknowledgementsNotFound(acknowledgementsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AcknowledgementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, acknowledgementsId, {
        documentId: fields.documentId,
        personId: fields.personId,
        acknowledgedAt: fields.acknowledgedAt,
      });
      if (!row) {
        throw acknowledgementsNotFound(acknowledgementsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "acknowledgements",
        acknowledgementsId,
        correlationId,
      );
      const mapped = toAcknowledgements(row);



      await outbox.append(
        createAcknowledgementsEvent(
          "updated",
          { acknowledgementsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAcknowledgements(updated);
  }

}

export async function getAcknowledgementsService(): Promise<AcknowledgementsService> {
  return new AcknowledgementsService(await getDatabaseClient());
}
