import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  PartnersRepository,
  toPartners,
} from "../repositories/partners.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  partnersNotFound,
  partnersInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createPartnersEvent, partnersEventNames } from "../events/index.ts";
import {
  PARTNERS_STATUSES,
  PARTNERS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface PartnersListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreatePartnersInput {
  name: string;
  partnerType?: string;
  contactName?: string;
  contactEmail?: string;
}

export interface UpdatePartnersInput {
  name?: string;
  partnerType?: string;
  contactName?: string;
  contactEmail?: string;
  status?: string;
}


export class PartnersService {
  private readonly repo: PartnersRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new PartnersRepository(db);
  }

  async list(clubId: string, query: PartnersListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PARTNERS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown partners status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toPartners), total, page, limit);
  }

  async get(clubId: string, partnersId: string) {
    const row = await this.repo.findById(clubId, partnersId);
    if (!row) {
      throw partnersNotFound(partnersId);
    }
    return toPartners(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePartnersInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new PartnersRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        partnerType: input.partnerType,
        contactName: input.contactName,
        contactEmail: input.contactEmail,
      });

      await outbox.append(
        createPartnersEvent(
          "created",
          toPartners(row),
          domainEventMeta(clubId, actorId, "partners", row.id, correlationId),
        ),
      );
      return row;
    });

    return toPartners(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    partnersId: string,
    fields: UpdatePartnersInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, partnersId);
    if (!existing) {
      throw partnersNotFound(partnersId);
    }

    if (fields.status !== undefined) {
      if (!PARTNERS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown partners status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PARTNERS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw partnersInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PartnersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, partnersId, {
        name: fields.name,
        partnerType: fields.partnerType,
        contactName: fields.contactName,
        contactEmail: fields.contactEmail,
        status: fields.status,
      });
      if (!row) {
        throw partnersNotFound(partnersId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "partners",
        partnersId,
        correlationId,
      );
      const mapped = toPartners(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createPartnersEvent(
            fields.status as keyof typeof partnersEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createPartnersEvent(
          "updated",
          { partnersId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toPartners(updated);
  }

}

export async function getPartnersService(): Promise<PartnersService> {
  return new PartnersService(await getDatabaseClient());
}
