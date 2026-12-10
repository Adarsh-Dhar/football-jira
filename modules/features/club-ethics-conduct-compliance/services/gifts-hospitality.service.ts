import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  GiftsHospitalityRepository,
  toGiftsHospitality,
} from "../repositories/gifts-hospitality.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  giftsHospitalityNotFound,
  giftsHospitalityInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createGiftsHospitalityEvent, giftsHospitalityEventNames } from "../events/index.ts";
import {
  GIFTS_HOSPITALITY_STATUSES,
  GIFTS_HOSPITALITY_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface GiftsHospitalityListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateGiftsHospitalityInput {
  giver: string;
  recipientId: string;
  valueEstimate?: number;
  description?: string;
}

export interface UpdateGiftsHospitalityInput {
  giver?: string;
  recipientId?: string;
  valueEstimate?: number;
  description?: string;
  status?: string;
}


export class GiftsHospitalityService {
  private readonly repo: GiftsHospitalityRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new GiftsHospitalityRepository(db);
  }

  async list(clubId: string, query: GiftsHospitalityListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !GIFTS_HOSPITALITY_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown gifts-hospitality status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toGiftsHospitality), total, page, limit);
  }

  async get(clubId: string, gifts_hospitalityId: string) {
    const row = await this.repo.findById(clubId, gifts_hospitalityId);
    if (!row) {
      throw giftsHospitalityNotFound(gifts_hospitalityId);
    }
    return toGiftsHospitality(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateGiftsHospitalityInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new GiftsHospitalityRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        giver: input.giver,
        recipientId: input.recipientId,
        valueEstimate: input.valueEstimate,
        description: input.description,
      });

      await outbox.append(
        createGiftsHospitalityEvent(
          "created",
          toGiftsHospitality(row),
          domainEventMeta(clubId, actorId, "gifts_hospitality", row.id, correlationId),
        ),
      );
      return row;
    });

    return toGiftsHospitality(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    gifts_hospitalityId: string,
    fields: UpdateGiftsHospitalityInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, gifts_hospitalityId);
    if (!existing) {
      throw giftsHospitalityNotFound(gifts_hospitalityId);
    }

    if (fields.status !== undefined) {
      if (!GIFTS_HOSPITALITY_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown gifts-hospitality status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          GIFTS_HOSPITALITY_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw giftsHospitalityInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new GiftsHospitalityRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, gifts_hospitalityId, {
        giver: fields.giver,
        recipientId: fields.recipientId,
        valueEstimate: fields.valueEstimate,
        description: fields.description,
        status: fields.status,
      });
      if (!row) {
        throw giftsHospitalityNotFound(gifts_hospitalityId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "gifts_hospitality",
        gifts_hospitalityId,
        correlationId,
      );
      const mapped = toGiftsHospitality(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createGiftsHospitalityEvent(
            fields.status as keyof typeof giftsHospitalityEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createGiftsHospitalityEvent(
          "updated",
          { gifts_hospitalityId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toGiftsHospitality(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    gifts_hospitalityId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      gifts_hospitalityId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    gifts_hospitalityId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      gifts_hospitalityId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    gifts_hospitalityId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, gifts_hospitalityId);
    if (!existing) {
      throw giftsHospitalityNotFound(gifts_hospitalityId);
    }
    if (
      !isValidTransition(
        GIFTS_HOSPITALITY_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw giftsHospitalityInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new GiftsHospitalityRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, gifts_hospitalityId, {
        status: targetStatus,
      });
      if (!row) {
        throw giftsHospitalityNotFound(gifts_hospitalityId);
      }

      await outbox.append(
        createGiftsHospitalityEvent(
          targetStatus as keyof typeof giftsHospitalityEventNames,
          toGiftsHospitality(row),
          domainEventMeta(
            clubId,
            actorId,
            "gifts_hospitality",
            gifts_hospitalityId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toGiftsHospitality(updated);
  }

}

export async function getGiftsHospitalityService(): Promise<GiftsHospitalityService> {
  return new GiftsHospitalityService(await getDatabaseClient());
}
