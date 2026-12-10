import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BriefingsRepository,
  toBriefings,
} from "../repositories/briefings.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  briefingsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBriefingsEvent, briefingsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface BriefingsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBriefingsInput {
  appearanceId: string;
  contentRef?: string;
}

export interface UpdateBriefingsInput {
  appearanceId?: string;
  contentRef?: string;
}


export class BriefingsService {
  private readonly repo: BriefingsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BriefingsRepository(db);
  }

  async list(clubId: string, query: BriefingsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toBriefings), total, page, limit);
  }

  async get(clubId: string, briefingsId: string) {
    const row = await this.repo.findById(clubId, briefingsId);
    if (!row) {
      throw briefingsNotFound(briefingsId);
    }
    return toBriefings(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBriefingsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BriefingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        appearanceId: input.appearanceId,
        contentRef: input.contentRef,
      });

      await outbox.append(
        createBriefingsEvent(
          "created",
          toBriefings(row),
          domainEventMeta(clubId, actorId, "briefings", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBriefings(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    briefingsId: string,
    fields: UpdateBriefingsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, briefingsId);
    if (!existing) {
      throw briefingsNotFound(briefingsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BriefingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, briefingsId, {
        appearanceId: fields.appearanceId,
        contentRef: fields.contentRef,
      });
      if (!row) {
        throw briefingsNotFound(briefingsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "briefings",
        briefingsId,
        correlationId,
      );
      const mapped = toBriefings(row);



      await outbox.append(
        createBriefingsEvent(
          "updated",
          { briefingsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBriefings(updated);
  }

}

export async function getBriefingsService(): Promise<BriefingsService> {
  return new BriefingsService(await getDatabaseClient());
}
