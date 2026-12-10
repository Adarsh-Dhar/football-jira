import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RoomAllocationsRepository,
  toRoomAllocations,
} from "../repositories/room-allocations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  roomAllocationsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRoomAllocationsEvent, roomAllocationsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface RoomAllocationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRoomAllocationsInput {
  reservationId: string;
  personId: string;
  roomLabel?: string;
}

export interface UpdateRoomAllocationsInput {
  reservationId?: string;
  personId?: string;
  roomLabel?: string;
}


export class RoomAllocationsService {
  private readonly repo: RoomAllocationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RoomAllocationsRepository(db);
  }

  async list(clubId: string, query: RoomAllocationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toRoomAllocations), total, page, limit);
  }

  async get(clubId: string, room_allocationsId: string) {
    const row = await this.repo.findById(clubId, room_allocationsId);
    if (!row) {
      throw roomAllocationsNotFound(room_allocationsId);
    }
    return toRoomAllocations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRoomAllocationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RoomAllocationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        reservationId: input.reservationId,
        personId: input.personId,
        roomLabel: input.roomLabel,
      });

      await outbox.append(
        createRoomAllocationsEvent(
          "created",
          toRoomAllocations(row),
          domainEventMeta(clubId, actorId, "room_allocations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRoomAllocations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    room_allocationsId: string,
    fields: UpdateRoomAllocationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, room_allocationsId);
    if (!existing) {
      throw roomAllocationsNotFound(room_allocationsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RoomAllocationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, room_allocationsId, {
        reservationId: fields.reservationId,
        personId: fields.personId,
        roomLabel: fields.roomLabel,
      });
      if (!row) {
        throw roomAllocationsNotFound(room_allocationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "room_allocations",
        room_allocationsId,
        correlationId,
      );
      const mapped = toRoomAllocations(row);



      await outbox.append(
        createRoomAllocationsEvent(
          "updated",
          { room_allocationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRoomAllocations(updated);
  }

}

export async function getRoomAllocationsService(): Promise<RoomAllocationsService> {
  return new RoomAllocationsService(await getDatabaseClient());
}
