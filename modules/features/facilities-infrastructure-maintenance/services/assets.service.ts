import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AssetsRepository,
  toAssets,
} from "../repositories/assets.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  assetsNotFound,
  assetsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAssetsEvent, assetsEventNames } from "../events/index.ts";
import {
  ASSETS_STATUSES,
  ASSETS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AssetsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAssetsInput {
  name: string;
  assetTag?: string;
  category?: string;
  location?: string;
}

export interface UpdateAssetsInput {
  name?: string;
  assetTag?: string;
  category?: string;
  location?: string;
  status?: string;
}


export class AssetsService {
  private readonly repo: AssetsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AssetsRepository(db);
  }

  async list(clubId: string, query: AssetsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ASSETS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown assets status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAssets), total, page, limit);
  }

  async get(clubId: string, assetsId: string) {
    const row = await this.repo.findById(clubId, assetsId);
    if (!row) {
      throw assetsNotFound(assetsId);
    }
    return toAssets(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAssetsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AssetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        assetTag: input.assetTag,
        category: input.category,
        location: input.location,
      });

      await outbox.append(
        createAssetsEvent(
          "created",
          toAssets(row),
          domainEventMeta(clubId, actorId, "assets", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAssets(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    assetsId: string,
    fields: UpdateAssetsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, assetsId);
    if (!existing) {
      throw assetsNotFound(assetsId);
    }

    if (fields.status !== undefined) {
      if (!ASSETS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown assets status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ASSETS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw assetsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AssetsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, assetsId, {
        name: fields.name,
        assetTag: fields.assetTag,
        category: fields.category,
        location: fields.location,
        status: fields.status,
      });
      if (!row) {
        throw assetsNotFound(assetsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "assets",
        assetsId,
        correlationId,
      );
      const mapped = toAssets(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAssetsEvent(
            fields.status as keyof typeof assetsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAssetsEvent(
          "updated",
          { assetsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAssets(updated);
  }

}

export async function getAssetsService(): Promise<AssetsService> {
  return new AssetsService(await getDatabaseClient());
}
