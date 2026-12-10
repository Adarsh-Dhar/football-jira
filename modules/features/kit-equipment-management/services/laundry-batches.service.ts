import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  LaundryBatchesRepository,
  toLaundryBatches,
} from "../repositories/laundry-batches.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  laundryBatchesNotFound,
  laundryBatchesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createLaundryBatchesEvent, laundryBatchesEventNames } from "../events/index.ts";
import {
  LAUNDRY_BATCHES_STATUSES,
  LAUNDRY_BATCHES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface LaundryBatchesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateLaundryBatchesInput {
  label: string;
  receivedOn?: string;
}

export interface UpdateLaundryBatchesInput {
  label?: string;
  receivedOn?: string;
  status?: string;
}


export class LaundryBatchesService {
  private readonly repo: LaundryBatchesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new LaundryBatchesRepository(db);
  }

  async list(clubId: string, query: LaundryBatchesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !LAUNDRY_BATCHES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown laundry-batches status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toLaundryBatches), total, page, limit);
  }

  async get(clubId: string, laundry_batchesId: string) {
    const row = await this.repo.findById(clubId, laundry_batchesId);
    if (!row) {
      throw laundryBatchesNotFound(laundry_batchesId);
    }
    return toLaundryBatches(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateLaundryBatchesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new LaundryBatchesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        label: input.label,
        receivedOn: input.receivedOn,
      });

      await outbox.append(
        createLaundryBatchesEvent(
          "created",
          toLaundryBatches(row),
          domainEventMeta(clubId, actorId, "laundry_batches", row.id, correlationId),
        ),
      );
      return row;
    });

    return toLaundryBatches(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    laundry_batchesId: string,
    fields: UpdateLaundryBatchesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, laundry_batchesId);
    if (!existing) {
      throw laundryBatchesNotFound(laundry_batchesId);
    }

    if (fields.status !== undefined) {
      if (!LAUNDRY_BATCHES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown laundry-batches status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          LAUNDRY_BATCHES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw laundryBatchesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LaundryBatchesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, laundry_batchesId, {
        label: fields.label,
        receivedOn: fields.receivedOn,
        status: fields.status,
      });
      if (!row) {
        throw laundryBatchesNotFound(laundry_batchesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "laundry_batches",
        laundry_batchesId,
        correlationId,
      );
      const mapped = toLaundryBatches(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createLaundryBatchesEvent(
            fields.status as keyof typeof laundryBatchesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createLaundryBatchesEvent(
          "updated",
          { laundry_batchesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toLaundryBatches(updated);
  }

}

export async function getLaundryBatchesService(): Promise<LaundryBatchesService> {
  return new LaundryBatchesService(await getDatabaseClient());
}
