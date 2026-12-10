import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReservationsRepository,
  toReservations,
} from "../repositories/reservations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  reservationsNotFound,
  reservationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createReservationsEvent, reservationsEventNames } from "../events/index.ts";
import {
  RESERVATIONS_STATUSES,
  RESERVATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ReservationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateReservationsInput {
  accommodationId: string;
  tripId?: string;
  checkIn: string;
  checkOut: string;
}

export interface UpdateReservationsInput {
  accommodationId?: string;
  tripId?: string;
  checkIn?: string;
  checkOut?: string;
  status?: string;
}


export class ReservationsService {
  private readonly repo: ReservationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ReservationsRepository(db);
  }

  async list(clubId: string, query: ReservationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RESERVATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown reservations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toReservations), total, page, limit);
  }

  async get(clubId: string, reservationsId: string) {
    const row = await this.repo.findById(clubId, reservationsId);
    if (!row) {
      throw reservationsNotFound(reservationsId);
    }
    return toReservations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReservationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ReservationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        accommodationId: input.accommodationId,
        tripId: input.tripId,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
      });

      await outbox.append(
        createReservationsEvent(
          "created",
          toReservations(row),
          domainEventMeta(clubId, actorId, "reservations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toReservations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    reservationsId: string,
    fields: UpdateReservationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, reservationsId);
    if (!existing) {
      throw reservationsNotFound(reservationsId);
    }

    if (fields.status !== undefined) {
      if (!RESERVATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown reservations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RESERVATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw reservationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReservationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, reservationsId, {
        accommodationId: fields.accommodationId,
        tripId: fields.tripId,
        checkIn: fields.checkIn,
        checkOut: fields.checkOut,
        status: fields.status,
      });
      if (!row) {
        throw reservationsNotFound(reservationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "reservations",
        reservationsId,
        correlationId,
      );
      const mapped = toReservations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createReservationsEvent(
            fields.status as keyof typeof reservationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createReservationsEvent(
          "updated",
          { reservationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toReservations(updated);
  }
  /** approve -> cancelled */
  async approve(
    clubId: string,
    actorId: string | undefined,
    reservationsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      reservationsId,
      "cancelled",
      correlationId,
    );
  }
  /** reject -> cancelled */
  async reject(
    clubId: string,
    actorId: string | undefined,
    reservationsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      reservationsId,
      "cancelled",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    reservationsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, reservationsId);
    if (!existing) {
      throw reservationsNotFound(reservationsId);
    }
    if (
      !isValidTransition(
        RESERVATIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw reservationsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReservationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, reservationsId, {
        status: targetStatus,
      });
      if (!row) {
        throw reservationsNotFound(reservationsId);
      }

      await outbox.append(
        createReservationsEvent(
          targetStatus as keyof typeof reservationsEventNames,
          toReservations(row),
          domainEventMeta(
            clubId,
            actorId,
            "reservations",
            reservationsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toReservations(updated);
  }

}

export async function getReservationsService(): Promise<ReservationsService> {
  return new ReservationsService(await getDatabaseClient());
}
