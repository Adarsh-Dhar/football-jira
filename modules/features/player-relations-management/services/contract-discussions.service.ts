import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ContractDiscussionsRepository,
  toContractDiscussions,
} from "../repositories/contract-discussions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  contractDiscussionsNotFound,
  contractDiscussionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createContractDiscussionsEvent, contractDiscussionsEventNames } from "../events/index.ts";
import {
  CONTRACT_DISCUSSIONS_STATUSES,
  CONTRACT_DISCUSSIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ContractDiscussionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateContractDiscussionsInput {
  playerId: string;
  scheduledAt?: string;
}

export interface UpdateContractDiscussionsInput {
  playerId?: string;
  scheduledAt?: string;
  status?: string;
}


export class ContractDiscussionsService {
  private readonly repo: ContractDiscussionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ContractDiscussionsRepository(db);
  }

  async list(clubId: string, query: ContractDiscussionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CONTRACT_DISCUSSIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown contract-discussions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toContractDiscussions), total, page, limit);
  }

  async get(clubId: string, contract_discussionsId: string) {
    const row = await this.repo.findById(clubId, contract_discussionsId);
    if (!row) {
      throw contractDiscussionsNotFound(contract_discussionsId);
    }
    return toContractDiscussions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateContractDiscussionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ContractDiscussionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        scheduledAt: input.scheduledAt,
      });

      await outbox.append(
        createContractDiscussionsEvent(
          "created",
          toContractDiscussions(row),
          domainEventMeta(clubId, actorId, "contract_discussions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toContractDiscussions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    contract_discussionsId: string,
    fields: UpdateContractDiscussionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, contract_discussionsId);
    if (!existing) {
      throw contractDiscussionsNotFound(contract_discussionsId);
    }

    if (fields.status !== undefined) {
      if (!CONTRACT_DISCUSSIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown contract-discussions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CONTRACT_DISCUSSIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw contractDiscussionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContractDiscussionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, contract_discussionsId, {
        playerId: fields.playerId,
        scheduledAt: fields.scheduledAt,
        status: fields.status,
      });
      if (!row) {
        throw contractDiscussionsNotFound(contract_discussionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "contract_discussions",
        contract_discussionsId,
        correlationId,
      );
      const mapped = toContractDiscussions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createContractDiscussionsEvent(
            fields.status as keyof typeof contractDiscussionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createContractDiscussionsEvent(
          "updated",
          { contract_discussionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toContractDiscussions(updated);
  }

}

export async function getContractDiscussionsService(): Promise<ContractDiscussionsService> {
  return new ContractDiscussionsService(await getDatabaseClient());
}
