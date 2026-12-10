import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CorrespondenceRepository,
  toCorrespondence,
} from "../repositories/correspondence.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  correspondenceNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCorrespondenceEvent, correspondenceEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface CorrespondenceListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCorrespondenceInput {
  subject: string;
  direction?: string;
  sentOn?: string;
  contentRef?: string;
}

export interface UpdateCorrespondenceInput {
  subject?: string;
  direction?: string;
  sentOn?: string;
  contentRef?: string;
}


export class CorrespondenceService {
  private readonly repo: CorrespondenceRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CorrespondenceRepository(db);
  }

  async list(clubId: string, query: CorrespondenceListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toCorrespondence), total, page, limit);
  }

  async get(clubId: string, correspondenceId: string) {
    const row = await this.repo.findById(clubId, correspondenceId);
    if (!row) {
      throw correspondenceNotFound(correspondenceId);
    }
    return toCorrespondence(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCorrespondenceInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CorrespondenceRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        subject: input.subject,
        direction: input.direction,
        sentOn: input.sentOn,
        contentRef: input.contentRef,
      });

      await outbox.append(
        createCorrespondenceEvent(
          "created",
          toCorrespondence(row),
          domainEventMeta(clubId, actorId, "correspondence", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCorrespondence(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    correspondenceId: string,
    fields: UpdateCorrespondenceInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, correspondenceId);
    if (!existing) {
      throw correspondenceNotFound(correspondenceId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CorrespondenceRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, correspondenceId, {
        subject: fields.subject,
        direction: fields.direction,
        sentOn: fields.sentOn,
        contentRef: fields.contentRef,
      });
      if (!row) {
        throw correspondenceNotFound(correspondenceId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "correspondence",
        correspondenceId,
        correlationId,
      );
      const mapped = toCorrespondence(row);



      await outbox.append(
        createCorrespondenceEvent(
          "updated",
          { correspondenceId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCorrespondence(updated);
  }

}

export async function getCorrespondenceService(): Promise<CorrespondenceService> {
  return new CorrespondenceService(await getDatabaseClient());
}
