import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TransfersRepository,
  toTransfers,
} from "../repositories/transfers.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  transfersNotFound,
  transfersInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTransfersEvent, transfersEventNames } from "../events/index.ts";
import {
  TRANSFERS_STATUSES,
  TRANSFERS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TransfersListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTransfersInput {
  tripId: string;
  pickupAt?: string;
  pickupLocation?: string;
  vehicleRef?: string;
}

export interface UpdateTransfersInput {
  tripId?: string;
  pickupAt?: string;
  pickupLocation?: string;
  vehicleRef?: string;
  status?: string;
}


export class TransfersService {
  private readonly repo: TransfersRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TransfersRepository(db);
  }

  async list(clubId: string, query: TransfersListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRANSFERS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown transfers status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTransfers), total, page, limit);
  }

  async get(clubId: string, transfersId: string) {
    const row = await this.repo.findById(clubId, transfersId);
    if (!row) {
      throw transfersNotFound(transfersId);
    }
    return toTransfers(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTransfersInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TransfersRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        pickupAt: input.pickupAt,
        pickupLocation: input.pickupLocation,
        vehicleRef: input.vehicleRef,
      });

      await outbox.append(
        createTransfersEvent(
          "created",
          toTransfers(row),
          domainEventMeta(clubId, actorId, "transfers", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTransfers(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    transfersId: string,
    fields: UpdateTransfersInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, transfersId);
    if (!existing) {
      throw transfersNotFound(transfersId);
    }

    if (fields.status !== undefined) {
      if (!TRANSFERS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown transfers status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRANSFERS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw transfersInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TransfersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, transfersId, {
        tripId: fields.tripId,
        pickupAt: fields.pickupAt,
        pickupLocation: fields.pickupLocation,
        vehicleRef: fields.vehicleRef,
        status: fields.status,
      });
      if (!row) {
        throw transfersNotFound(transfersId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "transfers",
        transfersId,
        correlationId,
      );
      const mapped = toTransfers(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTransfersEvent(
            fields.status as keyof typeof transfersEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTransfersEvent(
          "updated",
          { transfersId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTransfers(updated);
  }

}

export async function getTransfersService(): Promise<TransfersService> {
  return new TransfersService(await getDatabaseClient());
}
