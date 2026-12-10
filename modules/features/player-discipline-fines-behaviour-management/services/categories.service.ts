import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CategoriesRepository,
  toCategories,
} from "../repositories/categories.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  categoriesNotFound,
  categoriesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCategoriesEvent, categoriesEventNames } from "../events/index.ts";
import {
  CATEGORIES_STATUSES,
  CATEGORIES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CategoriesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCategoriesInput {
  name: string;
  categoryGroup: string;
  policyId?: string;
  defaultAmount?: number;
}

export interface UpdateCategoriesInput {
  name?: string;
  categoryGroup?: string;
  policyId?: string;
  defaultAmount?: number;
  status?: string;
}


export class CategoriesService {
  private readonly repo: CategoriesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CategoriesRepository(db);
  }

  async list(clubId: string, query: CategoriesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CATEGORIES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown categories status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCategories), total, page, limit);
  }

  async get(clubId: string, categoriesId: string) {
    const row = await this.repo.findById(clubId, categoriesId);
    if (!row) {
      throw categoriesNotFound(categoriesId);
    }
    return toCategories(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCategoriesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CategoriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        categoryGroup: input.categoryGroup,
        policyId: input.policyId,
        defaultAmount: input.defaultAmount,
      });

      await outbox.append(
        createCategoriesEvent(
          "created",
          toCategories(row),
          domainEventMeta(clubId, actorId, "categories", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCategories(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    categoriesId: string,
    fields: UpdateCategoriesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, categoriesId);
    if (!existing) {
      throw categoriesNotFound(categoriesId);
    }

    if (fields.status !== undefined) {
      if (!CATEGORIES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown categories status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CATEGORIES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw categoriesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CategoriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, categoriesId, {
        name: fields.name,
        categoryGroup: fields.categoryGroup,
        policyId: fields.policyId,
        defaultAmount: fields.defaultAmount,
        status: fields.status,
      });
      if (!row) {
        throw categoriesNotFound(categoriesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "categories",
        categoriesId,
        correlationId,
      );
      const mapped = toCategories(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCategoriesEvent(
            fields.status as keyof typeof categoriesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCategoriesEvent(
          "updated",
          { categoriesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCategories(updated);
  }

}

export async function getCategoriesService(): Promise<CategoriesService> {
  return new CategoriesService(await getDatabaseClient());
}
