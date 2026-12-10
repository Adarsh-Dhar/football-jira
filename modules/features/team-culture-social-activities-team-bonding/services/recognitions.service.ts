import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RecognitionsRepository,
  toRecognitions,
} from "../repositories/recognitions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  recognitionsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRecognitionsEvent, recognitionsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface RecognitionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRecognitionsInput {
  personId?: string;
  title: string;
  awardedOn?: string;
}

export interface UpdateRecognitionsInput {
  personId?: string;
  title?: string;
  awardedOn?: string;
}


export class RecognitionsService {
  private readonly repo: RecognitionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RecognitionsRepository(db);
  }

  async list(clubId: string, query: RecognitionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toRecognitions), total, page, limit);
  }

  async get(clubId: string, recognitionsId: string) {
    const row = await this.repo.findById(clubId, recognitionsId);
    if (!row) {
      throw recognitionsNotFound(recognitionsId);
    }
    return toRecognitions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRecognitionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RecognitionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        personId: input.personId,
        title: input.title,
        awardedOn: input.awardedOn,
      });

      await outbox.append(
        createRecognitionsEvent(
          "created",
          toRecognitions(row),
          domainEventMeta(clubId, actorId, "recognitions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRecognitions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    recognitionsId: string,
    fields: UpdateRecognitionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, recognitionsId);
    if (!existing) {
      throw recognitionsNotFound(recognitionsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RecognitionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, recognitionsId, {
        personId: fields.personId,
        title: fields.title,
        awardedOn: fields.awardedOn,
      });
      if (!row) {
        throw recognitionsNotFound(recognitionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "recognitions",
        recognitionsId,
        correlationId,
      );
      const mapped = toRecognitions(row);



      await outbox.append(
        createRecognitionsEvent(
          "updated",
          { recognitionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRecognitions(updated);
  }

}

export async function getRecognitionsService(): Promise<RecognitionsService> {
  return new RecognitionsService(await getDatabaseClient());
}
