import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RepairRequestsRepository,
  toRepairRequests,
} from "../repositories/repair-requests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  repairRequestsNotFound,
  repairRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRepairRequestsEvent, repairRequestsEventNames } from "../events/index.ts";
import {
  REPAIR_REQUESTS_STATUSES,
  REPAIR_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RepairRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRepairRequestsInput {
  facilityId?: string;
  title: string;
  description?: string;
  priority?: string;
}

export interface UpdateRepairRequestsInput {
  facilityId?: string;
  title?: string;
  description?: string;
  priority?: string;
  status?: string;
}


export class RepairRequestsService {
  private readonly repo: RepairRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RepairRequestsRepository(db);
  }

  async list(clubId: string, query: RepairRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REPAIR_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown repair-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRepairRequests), total, page, limit);
  }

  async get(clubId: string, repair_requestsId: string) {
    const row = await this.repo.findById(clubId, repair_requestsId);
    if (!row) {
      throw repairRequestsNotFound(repair_requestsId);
    }
    return toRepairRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRepairRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RepairRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        facilityId: input.facilityId,
        title: input.title,
        description: input.description,
        priority: input.priority,
      });

      await outbox.append(
        createRepairRequestsEvent(
          "created",
          toRepairRequests(row),
          domainEventMeta(clubId, actorId, "repair_requests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRepairRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    repair_requestsId: string,
    fields: UpdateRepairRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, repair_requestsId);
    if (!existing) {
      throw repairRequestsNotFound(repair_requestsId);
    }

    if (fields.status !== undefined) {
      if (!REPAIR_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown repair-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          REPAIR_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw repairRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RepairRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, repair_requestsId, {
        facilityId: fields.facilityId,
        title: fields.title,
        description: fields.description,
        priority: fields.priority,
        status: fields.status,
      });
      if (!row) {
        throw repairRequestsNotFound(repair_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "repair_requests",
        repair_requestsId,
        correlationId,
      );
      const mapped = toRepairRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRepairRequestsEvent(
            fields.status as keyof typeof repairRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRepairRequestsEvent(
          "updated",
          { repair_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRepairRequests(updated);
  }

}

export async function getRepairRequestsService(): Promise<RepairRequestsService> {
  return new RepairRequestsService(await getDatabaseClient());
}
