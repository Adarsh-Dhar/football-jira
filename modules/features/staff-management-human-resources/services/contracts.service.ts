import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ContractsRepository,
  toContracts,
} from "../repositories/contracts.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  contractsNotFound,
  contractsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createContractsEvent, contractsEventNames } from "../events/index.ts";
import {
  CONTRACTS_STATUSES,
  CONTRACTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ContractsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateContractsInput {
  staffId: string;
  contractType?: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateContractsInput {
  staffId?: string;
  contractType?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class ContractsService {
  private readonly repo: ContractsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ContractsRepository(db);
  }

  async list(clubId: string, query: ContractsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CONTRACTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown contracts status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toContracts), total, page, limit);
  }

  async get(clubId: string, contractsId: string) {
    const row = await this.repo.findById(clubId, contractsId);
    if (!row) {
      throw contractsNotFound(contractsId);
    }
    return toContracts(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateContractsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ContractsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        contractType: input.contractType,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createContractsEvent(
          "created",
          toContracts(row),
          domainEventMeta(clubId, actorId, "contracts", row.id, correlationId),
        ),
      );
      return row;
    });

    return toContracts(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    contractsId: string,
    fields: UpdateContractsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, contractsId);
    if (!existing) {
      throw contractsNotFound(contractsId);
    }

    if (fields.status !== undefined) {
      if (!CONTRACTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown contracts status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CONTRACTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw contractsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, contractsId, {
        staffId: fields.staffId,
        contractType: fields.contractType,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw contractsNotFound(contractsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "contracts",
        contractsId,
        correlationId,
      );
      const mapped = toContracts(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createContractsEvent(
            fields.status as keyof typeof contractsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createContractsEvent(
          "updated",
          { contractsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toContracts(updated);
  }

}

export async function getContractsService(): Promise<ContractsService> {
  return new ContractsService(await getDatabaseClient());
}
