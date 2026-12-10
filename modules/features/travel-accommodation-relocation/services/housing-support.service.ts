import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  HousingSupportRepository,
  toHousingSupport,
} from "../repositories/housing-support.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  housingSupportNotFound,
  housingSupportInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createHousingSupportEvent, housingSupportEventNames } from "../events/index.ts";
import {
  HOUSING_SUPPORT_STATUSES,
  HOUSING_SUPPORT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface HousingSupportListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateHousingSupportInput {
  caseId: string;
  description?: string;
}

export interface UpdateHousingSupportInput {
  caseId?: string;
  description?: string;
  status?: string;
}


export class HousingSupportService {
  private readonly repo: HousingSupportRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new HousingSupportRepository(db);
  }

  async list(clubId: string, query: HousingSupportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !HOUSING_SUPPORT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown housing-support status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toHousingSupport), total, page, limit);
  }

  async get(clubId: string, housing_supportId: string) {
    const row = await this.repo.findById(clubId, housing_supportId);
    if (!row) {
      throw housingSupportNotFound(housing_supportId);
    }
    return toHousingSupport(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateHousingSupportInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new HousingSupportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        caseId: input.caseId,
        description: input.description,
      });

      await outbox.append(
        createHousingSupportEvent(
          "created",
          toHousingSupport(row),
          domainEventMeta(clubId, actorId, "housing_support", row.id, correlationId),
        ),
      );
      return row;
    });

    return toHousingSupport(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    housing_supportId: string,
    fields: UpdateHousingSupportInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, housing_supportId);
    if (!existing) {
      throw housingSupportNotFound(housing_supportId);
    }

    if (fields.status !== undefined) {
      if (!HOUSING_SUPPORT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown housing-support status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          HOUSING_SUPPORT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw housingSupportInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new HousingSupportRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, housing_supportId, {
        caseId: fields.caseId,
        description: fields.description,
        status: fields.status,
      });
      if (!row) {
        throw housingSupportNotFound(housing_supportId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "housing_support",
        housing_supportId,
        correlationId,
      );
      const mapped = toHousingSupport(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createHousingSupportEvent(
            fields.status as keyof typeof housingSupportEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createHousingSupportEvent(
          "updated",
          { housing_supportId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toHousingSupport(updated);
  }

}

export async function getHousingSupportService(): Promise<HousingSupportService> {
  return new HousingSupportService(await getDatabaseClient());
}
