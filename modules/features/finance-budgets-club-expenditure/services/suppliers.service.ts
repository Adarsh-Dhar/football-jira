import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SuppliersRepository,
  toSuppliers,
} from "../repositories/suppliers.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  suppliersNotFound,
  suppliersInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSuppliersEvent, suppliersEventNames } from "../events/index.ts";
import {
  SUPPLIERS_STATUSES,
  SUPPLIERS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SuppliersListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSuppliersInput {
  name: string;
  category?: string;
  contactName?: string;
  contactEmail?: string;
}

export interface UpdateSuppliersInput {
  name?: string;
  category?: string;
  contactName?: string;
  contactEmail?: string;
  status?: string;
}


export class SuppliersService {
  private readonly repo: SuppliersRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SuppliersRepository(db);
  }

  async list(clubId: string, query: SuppliersListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SUPPLIERS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown suppliers status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSuppliers), total, page, limit);
  }

  async get(clubId: string, suppliersId: string) {
    const row = await this.repo.findById(clubId, suppliersId);
    if (!row) {
      throw suppliersNotFound(suppliersId);
    }
    return toSuppliers(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSuppliersInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SuppliersRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        category: input.category,
        contactName: input.contactName,
        contactEmail: input.contactEmail,
      });

      await outbox.append(
        createSuppliersEvent(
          "created",
          toSuppliers(row),
          domainEventMeta(clubId, actorId, "suppliers", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSuppliers(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    suppliersId: string,
    fields: UpdateSuppliersInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, suppliersId);
    if (!existing) {
      throw suppliersNotFound(suppliersId);
    }

    if (fields.status !== undefined) {
      if (!SUPPLIERS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown suppliers status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SUPPLIERS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw suppliersInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SuppliersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, suppliersId, {
        name: fields.name,
        category: fields.category,
        contactName: fields.contactName,
        contactEmail: fields.contactEmail,
        status: fields.status,
      });
      if (!row) {
        throw suppliersNotFound(suppliersId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "suppliers",
        suppliersId,
        correlationId,
      );
      const mapped = toSuppliers(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSuppliersEvent(
            fields.status as keyof typeof suppliersEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSuppliersEvent(
          "updated",
          { suppliersId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSuppliers(updated);
  }

}

export async function getSuppliersService(): Promise<SuppliersService> {
  return new SuppliersService(await getDatabaseClient());
}
