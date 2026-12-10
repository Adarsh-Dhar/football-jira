import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ContractorsRepository,
  toContractors,
} from "../repositories/contractors.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  contractorsNotFound,
  contractorsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createContractorsEvent, contractorsEventNames } from "../events/index.ts";
import {
  CONTRACTORS_STATUSES,
  CONTRACTORS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ContractorsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateContractorsInput {
  name: string;
  trade?: string;
  contactName?: string;
  contactEmail?: string;
}

export interface UpdateContractorsInput {
  name?: string;
  trade?: string;
  contactName?: string;
  contactEmail?: string;
  status?: string;
}


export class ContractorsService {
  private readonly repo: ContractorsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ContractorsRepository(db);
  }

  async list(clubId: string, query: ContractorsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CONTRACTORS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown contractors status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toContractors), total, page, limit);
  }

  async get(clubId: string, contractorsId: string) {
    const row = await this.repo.findById(clubId, contractorsId);
    if (!row) {
      throw contractorsNotFound(contractorsId);
    }
    return toContractors(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateContractorsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ContractorsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        trade: input.trade,
        contactName: input.contactName,
        contactEmail: input.contactEmail,
      });

      await outbox.append(
        createContractorsEvent(
          "created",
          toContractors(row),
          domainEventMeta(clubId, actorId, "contractors", row.id, correlationId),
        ),
      );
      return row;
    });

    return toContractors(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    contractorsId: string,
    fields: UpdateContractorsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, contractorsId);
    if (!existing) {
      throw contractorsNotFound(contractorsId);
    }

    if (fields.status !== undefined) {
      if (!CONTRACTORS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown contractors status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CONTRACTORS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw contractorsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractorsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, contractorsId, {
        name: fields.name,
        trade: fields.trade,
        contactName: fields.contactName,
        contactEmail: fields.contactEmail,
        status: fields.status,
      });
      if (!row) {
        throw contractorsNotFound(contractorsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "contractors",
        contractorsId,
        correlationId,
      );
      const mapped = toContractors(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createContractorsEvent(
            fields.status as keyof typeof contractorsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createContractorsEvent(
          "updated",
          { contractorsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toContractors(updated);
  }

}

export async function getContractorsService(): Promise<ContractorsService> {
  return new ContractorsService(await getDatabaseClient());
}
