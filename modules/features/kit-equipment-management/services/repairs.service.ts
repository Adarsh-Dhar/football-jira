import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RepairsRepository,
  toRepairs,
} from "../repositories/repairs.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  repairsNotFound,
  repairsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRepairsEvent, repairsEventNames } from "../events/index.ts";
import {
  REPAIRS_STATUSES,
  REPAIRS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RepairsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRepairsInput {
  itemId: string;
  issue: string;
}

export interface UpdateRepairsInput {
  itemId?: string;
  issue?: string;
  status?: string;
}


export class RepairsService {
  private readonly repo: RepairsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RepairsRepository(db);
  }

  async list(clubId: string, query: RepairsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REPAIRS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown repairs status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRepairs), total, page, limit);
  }

  async get(clubId: string, repairsId: string) {
    const row = await this.repo.findById(clubId, repairsId);
    if (!row) {
      throw repairsNotFound(repairsId);
    }
    return toRepairs(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRepairsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RepairsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        itemId: input.itemId,
        issue: input.issue,
      });

      await outbox.append(
        createRepairsEvent(
          "created",
          toRepairs(row),
          domainEventMeta(clubId, actorId, "repairs", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRepairs(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    repairsId: string,
    fields: UpdateRepairsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, repairsId);
    if (!existing) {
      throw repairsNotFound(repairsId);
    }

    if (fields.status !== undefined) {
      if (!REPAIRS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown repairs status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          REPAIRS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw repairsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RepairsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, repairsId, {
        itemId: fields.itemId,
        issue: fields.issue,
        status: fields.status,
      });
      if (!row) {
        throw repairsNotFound(repairsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "repairs",
        repairsId,
        correlationId,
      );
      const mapped = toRepairs(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRepairsEvent(
            fields.status as keyof typeof repairsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRepairsEvent(
          "updated",
          { repairsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRepairs(updated);
  }

}

export async function getRepairsService(): Promise<RepairsService> {
  return new RepairsService(await getDatabaseClient());
}
