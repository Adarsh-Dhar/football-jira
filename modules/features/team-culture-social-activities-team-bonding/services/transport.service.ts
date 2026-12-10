import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TransportRepository,
  toTransport,
} from "../repositories/transport.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  transportNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTransportEvent, transportEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface TransportListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTransportInput {
  eventId: string;
  transportRef?: string;
  pickupAt?: string;
}

export interface UpdateTransportInput {
  eventId?: string;
  transportRef?: string;
  pickupAt?: string;
}


export class TransportService {
  private readonly repo: TransportRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TransportRepository(db);
  }

  async list(clubId: string, query: TransportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toTransport), total, page, limit);
  }

  async get(clubId: string, transportId: string) {
    const row = await this.repo.findById(clubId, transportId);
    if (!row) {
      throw transportNotFound(transportId);
    }
    return toTransport(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTransportInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TransportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        transportRef: input.transportRef,
        pickupAt: input.pickupAt,
      });

      await outbox.append(
        createTransportEvent(
          "created",
          toTransport(row),
          domainEventMeta(clubId, actorId, "transport", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTransport(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    transportId: string,
    fields: UpdateTransportInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, transportId);
    if (!existing) {
      throw transportNotFound(transportId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TransportRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, transportId, {
        eventId: fields.eventId,
        transportRef: fields.transportRef,
        pickupAt: fields.pickupAt,
      });
      if (!row) {
        throw transportNotFound(transportId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "transport",
        transportId,
        correlationId,
      );
      const mapped = toTransport(row);



      await outbox.append(
        createTransportEvent(
          "updated",
          { transportId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTransport(updated);
  }

}

export async function getTransportService(): Promise<TransportService> {
  return new TransportService(await getDatabaseClient());
}
