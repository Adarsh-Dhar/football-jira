import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BrandPartnershipsRepository,
  toBrandPartnerships,
} from "../repositories/brand-partnerships.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  brandPartnershipsNotFound,
  brandPartnershipsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBrandPartnershipsEvent, brandPartnershipsEventNames } from "../events/index.ts";
import {
  BRAND_PARTNERSHIPS_STATUSES,
  BRAND_PARTNERSHIPS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface BrandPartnershipsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBrandPartnershipsInput {
  playerId: string;
  partner: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateBrandPartnershipsInput {
  playerId?: string;
  partner?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class BrandPartnershipsService {
  private readonly repo: BrandPartnershipsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BrandPartnershipsRepository(db);
  }

  async list(clubId: string, query: BrandPartnershipsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !BRAND_PARTNERSHIPS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown brand-partnerships status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toBrandPartnerships), total, page, limit);
  }

  async get(clubId: string, brand_partnershipsId: string) {
    const row = await this.repo.findById(clubId, brand_partnershipsId);
    if (!row) {
      throw brandPartnershipsNotFound(brand_partnershipsId);
    }
    return toBrandPartnerships(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBrandPartnershipsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BrandPartnershipsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        partner: input.partner,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createBrandPartnershipsEvent(
          "created",
          toBrandPartnerships(row),
          domainEventMeta(clubId, actorId, "brand_partnerships", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBrandPartnerships(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    brand_partnershipsId: string,
    fields: UpdateBrandPartnershipsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, brand_partnershipsId);
    if (!existing) {
      throw brandPartnershipsNotFound(brand_partnershipsId);
    }

    if (fields.status !== undefined) {
      if (!BRAND_PARTNERSHIPS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown brand-partnerships status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          BRAND_PARTNERSHIPS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw brandPartnershipsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BrandPartnershipsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, brand_partnershipsId, {
        playerId: fields.playerId,
        partner: fields.partner,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw brandPartnershipsNotFound(brand_partnershipsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "brand_partnerships",
        brand_partnershipsId,
        correlationId,
      );
      const mapped = toBrandPartnerships(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createBrandPartnershipsEvent(
            fields.status as keyof typeof brandPartnershipsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createBrandPartnershipsEvent(
          "updated",
          { brand_partnershipsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBrandPartnerships(updated);
  }

}

export async function getBrandPartnershipsService(): Promise<BrandPartnershipsService> {
  return new BrandPartnershipsService(await getDatabaseClient());
}
