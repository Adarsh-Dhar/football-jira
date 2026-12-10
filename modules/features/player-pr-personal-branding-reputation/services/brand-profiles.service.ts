import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BrandProfilesRepository,
  toBrandProfiles,
} from "../repositories/brand-profiles.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  brandProfilesNotFound,
  brandProfilesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBrandProfilesEvent, brandProfilesEventNames } from "../events/index.ts";
import {
  BRAND_PROFILES_STATUSES,
  BRAND_PROFILES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface BrandProfilesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBrandProfilesInput {
  playerId: string;
  positioning?: string;
  strategyRef?: string;
}

export interface UpdateBrandProfilesInput {
  playerId?: string;
  positioning?: string;
  strategyRef?: string;
  status?: string;
}


export class BrandProfilesService {
  private readonly repo: BrandProfilesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BrandProfilesRepository(db);
  }

  async list(clubId: string, query: BrandProfilesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !BRAND_PROFILES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown brand-profiles status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toBrandProfiles), total, page, limit);
  }

  async get(clubId: string, brand_profilesId: string) {
    const row = await this.repo.findById(clubId, brand_profilesId);
    if (!row) {
      throw brandProfilesNotFound(brand_profilesId);
    }
    return toBrandProfiles(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBrandProfilesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BrandProfilesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        positioning: input.positioning,
        strategyRef: input.strategyRef,
      });

      await outbox.append(
        createBrandProfilesEvent(
          "created",
          toBrandProfiles(row),
          domainEventMeta(clubId, actorId, "brand_profiles", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBrandProfiles(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    brand_profilesId: string,
    fields: UpdateBrandProfilesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, brand_profilesId);
    if (!existing) {
      throw brandProfilesNotFound(brand_profilesId);
    }

    if (fields.status !== undefined) {
      if (!BRAND_PROFILES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown brand-profiles status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          BRAND_PROFILES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw brandProfilesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BrandProfilesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, brand_profilesId, {
        playerId: fields.playerId,
        positioning: fields.positioning,
        strategyRef: fields.strategyRef,
        status: fields.status,
      });
      if (!row) {
        throw brandProfilesNotFound(brand_profilesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "brand_profiles",
        brand_profilesId,
        correlationId,
      );
      const mapped = toBrandProfiles(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createBrandProfilesEvent(
            fields.status as keyof typeof brandProfilesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createBrandProfilesEvent(
          "updated",
          { brand_profilesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBrandProfiles(updated);
  }

}

export async function getBrandProfilesService(): Promise<BrandProfilesService> {
  return new BrandProfilesService(await getDatabaseClient());
}
