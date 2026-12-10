import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BookingsRepository,
  toBookings,
} from "../repositories/bookings.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  bookingsNotFound,
  bookingsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBookingsEvent, bookingsEventNames } from "../events/index.ts";
import {
  BOOKINGS_STATUSES,
  BOOKINGS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface BookingsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBookingsInput {
  tripId: string;
  bookingType: string;
  provider?: string;
  reference?: string;
  startsAt?: string;
}

export interface UpdateBookingsInput {
  tripId?: string;
  bookingType?: string;
  provider?: string;
  reference?: string;
  startsAt?: string;
  status?: string;
}


export class BookingsService {
  private readonly repo: BookingsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BookingsRepository(db);
  }

  async list(clubId: string, query: BookingsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !BOOKINGS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown bookings status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toBookings), total, page, limit);
  }

  async get(clubId: string, bookingsId: string) {
    const row = await this.repo.findById(clubId, bookingsId);
    if (!row) {
      throw bookingsNotFound(bookingsId);
    }
    return toBookings(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBookingsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BookingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        bookingType: input.bookingType,
        provider: input.provider,
        reference: input.reference,
        startsAt: input.startsAt,
      });

      await outbox.append(
        createBookingsEvent(
          "created",
          toBookings(row),
          domainEventMeta(clubId, actorId, "bookings", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBookings(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    bookingsId: string,
    fields: UpdateBookingsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, bookingsId);
    if (!existing) {
      throw bookingsNotFound(bookingsId);
    }

    if (fields.status !== undefined) {
      if (!BOOKINGS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown bookings status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          BOOKINGS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw bookingsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BookingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, bookingsId, {
        tripId: fields.tripId,
        bookingType: fields.bookingType,
        provider: fields.provider,
        reference: fields.reference,
        startsAt: fields.startsAt,
        status: fields.status,
      });
      if (!row) {
        throw bookingsNotFound(bookingsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "bookings",
        bookingsId,
        correlationId,
      );
      const mapped = toBookings(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createBookingsEvent(
            fields.status as keyof typeof bookingsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createBookingsEvent(
          "updated",
          { bookingsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBookings(updated);
  }

}

export async function getBookingsService(): Promise<BookingsService> {
  return new BookingsService(await getDatabaseClient());
}
