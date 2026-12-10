import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TreatmentRoomRepository,
  toTreatmentRoomBooking,
} from "../repositories/treatment-room.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  treatmentRoomNotFound,
  treatmentRoomInvalidTransition,
  treatmentRoomInvalidWindow,
  treatmentRoomOverlap,
  invalidInput,
} from "../errors/index.ts";
import { createTreatmentRoomEvent } from "../events/index.ts";
import {
  TREATMENT_ROOM_STATUSES,
  TREATMENT_ROOM_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TreatmentRoomListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTreatmentRoomInput {
  room: string;
  startsAt: string;
  endsAt: string;
}

export interface UpdateTreatmentRoomInput {
  room?: string;
  startsAt?: string;
  endsAt?: string;
  status?: string;
}

function assertWindow(startsAt: string, endsAt: string) {
  if (new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
    throw treatmentRoomInvalidWindow({ startsAt, endsAt });
  }
}

export class TreatmentRoomService {
  private readonly rooms: TreatmentRoomRepository;

  constructor(private readonly db: SqlClient) {
    this.rooms = new TreatmentRoomRepository(db);
  }

  async list(clubId: string, query: TreatmentRoomListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !TREATMENT_ROOM_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown treatment room status: ${query.status}`);
    }

    const { rows, total } = await this.rooms.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTreatmentRoomBooking), total, page, limit);
  }

  async get(clubId: string, bookingId: string) {
    const row = await this.rooms.findById(clubId, bookingId);
    if (!row) {
      throw treatmentRoomNotFound(bookingId);
    }
    return toTreatmentRoomBooking(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTreatmentRoomInput,
    correlationId?: string,
  ) {
    assertWindow(input.startsAt, input.endsAt);

    const overlaps = await this.rooms.findOverlapping(
      clubId,
      input.room,
      input.startsAt,
      input.endsAt,
    );
    if (overlaps.length > 0) {
      throw treatmentRoomOverlap({
        room: input.room,
        conflictingBookingId: overlaps[0]!.id,
      });
    }

    const booking = await withTransaction(this.db, async (tx) => {
      const repo = new TreatmentRoomRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.create({
        clubId,
        room: input.room,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
      });

      await outbox.append(
        createTreatmentRoomEvent(
          "booked",
          toTreatmentRoomBooking(row),
          domainEventMeta(
            clubId,
            actorId,
            "treatment_room",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toTreatmentRoomBooking(booking);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    bookingId: string,
    fields: UpdateTreatmentRoomInput,
    correlationId?: string,
  ) {
    const existing = await this.rooms.findById(clubId, bookingId);
    if (!existing) {
      throw treatmentRoomNotFound(bookingId);
    }

    if (existing.status === "released") {
      throw treatmentRoomInvalidTransition({
        reason: `Booking ${bookingId} is released`,
      });
    }

    const nextStartsAt = fields.startsAt ?? String(existing.starts_at);
    const nextEndsAt = fields.endsAt ?? String(existing.ends_at);
    assertWindow(nextStartsAt, nextEndsAt);

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!TREATMENT_ROOM_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown treatment room status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TREATMENT_ROOM_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw treatmentRoomInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const windowChanged =
      (fields.startsAt !== undefined || fields.endsAt !== undefined) &&
      existing.status === "booked";

    if (windowChanged) {
      const overlaps = await this.rooms.findOverlapping(
        clubId,
        fields.room ?? existing.room,
        nextStartsAt,
        nextEndsAt,
        bookingId,
      );
      if (overlaps.length > 0) {
        throw treatmentRoomOverlap({
          room: fields.room ?? existing.room,
          conflictingBookingId: overlaps[0]!.id,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TreatmentRoomRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, bookingId, {
        room: fields.room,
        startsAt: fields.startsAt,
        endsAt: fields.endsAt,
        status: fields.status,
      });
      if (!row) {
        throw treatmentRoomNotFound(bookingId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "treatment_room",
        bookingId,
        correlationId,
      );
      const mapped = toTreatmentRoomBooking(row);

      if (fields.status === "released" && existing.status !== "released") {
        await outbox.append(
          createTreatmentRoomEvent("released", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createTreatmentRoomEvent(
            "updated",
            { booking: mapped, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toTreatmentRoomBooking(updated);
  }
}

export async function getTreatmentRoomService(): Promise<TreatmentRoomService> {
  return new TreatmentRoomService(await getDatabaseClient());
}
