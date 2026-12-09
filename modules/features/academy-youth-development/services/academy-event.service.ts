import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import { guardianNotFound, playerNotFound } from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createAcademyEvent } from "../events/index.ts";
import { GuardianRepository } from "../repositories/guardian.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import {
  AcademyEventRepository,
  toAcademyEvent,
  toEventParticipant,
} from "../repositories/academy-event.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const EVENT_TYPES = [
  "camp",
  "tournament",
  "parent_meeting",
  "development",
  "match",
  "other",
] as const;

const EVENT_STATUSES = [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
] as const;

/** Statuses from which cancellation is allowed. */
const CANCELLABLE = ["scheduled", "in_progress"];

const DEFAULT_DURATION_MS = 60 * 60 * 1000;

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  eventId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "academy_event",
    aggregateId: eventId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export interface EventListQuery {
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface CreateEventInput {
  title: string;
  type: string;
  startsAt: string;
  endsAt?: string;
  date?: string;
  location?: string;
  capacity?: number;
  description?: string;
}

export interface UpdateEventInput extends Partial<CreateEventInput> {}

export interface RegisterParticipantInput {
  playerId?: string;
  guardianId?: string;
  name?: string;
}

export class AcademyEventService {
  private readonly events: AcademyEventRepository;
  private readonly players: PlayerRepository;
  private readonly guardians: GuardianRepository;

  constructor(private readonly db: SqlClient) {
    this.events = new AcademyEventRepository(db);
    this.players = new PlayerRepository(db);
    this.guardians = new GuardianRepository(db);
  }

  private assertType(type: string) {
    if (!EVENT_TYPES.includes(type as never)) {
      throw new HttpError(400, `Unknown event type: ${type}`, {
        code: "validation_error",
      });
    }
  }

  private resolveWindow(input: {
    startsAt: string;
    endsAt?: string;
  }): { startsAt: string; endsAt: string } {
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw new HttpError(400, "Invalid startsAt timestamp", {
        code: "validation_error",
      });
    }
    const endsAt = input.endsAt
      ? new Date(input.endsAt)
      : new Date(startsAt.getTime() + DEFAULT_DURATION_MS);
    if (Number.isNaN(endsAt.getTime())) {
      throw new HttpError(400, "Invalid endsAt timestamp", {
        code: "validation_error",
      });
    }
    if (endsAt <= startsAt) {
      throw new HttpError(
        400,
        "endsAt must be after startsAt",
        { code: "validation_error" },
      );
    }
    return {
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
    };
  }

  async list(clubId: string, query: EventListQuery) {
    if (query.type) {
      this.assertType(query.type);
    }
    const { rows, total } = await this.events.list(clubId, {
      type: query.type,
      status: query.status,
      from: query.from,
      to: query.to,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toAcademyEvent),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async listByType(
    clubId: string,
    type: string,
    query: EventListQuery,
  ) {
    return this.list(clubId, { ...query, type });
  }

  async get(clubId: string, eventId: string) {
    const row = await this.events.findById(clubId, eventId);
    if (!row) {
      throw new HttpError(404, "Event not found", {
        code: "not_found",
        details: { eventId },
      });
    }

    const [participants, participantCount] = await Promise.all([
      this.events.listParticipants(clubId, eventId),
      this.events.countParticipants(clubId, eventId),
    ]);

    return {
      ...toAcademyEvent(row),
      participants: participants.map(toEventParticipant),
      participantCount,
    };
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEventInput,
    correlationId?: string,
  ) {
    this.assertType(input.type);
    const window = this.resolveWindow(input);

    const event = await withTransaction(this.db, async (tx) => {
      const repo = new AcademyEventRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        type: input.type,
        description: input.description,
        location: input.location,
        startsAt: window.startsAt,
        endsAt: window.endsAt,
        capacity: input.capacity,
        createdBy: actorId,
      });

      await outbox.append(
        createAcademyEvent(
          "created",
          toAcademyEvent(row),
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toAcademyEvent(event);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    eventId: string,
    input: UpdateEventInput,
  ) {
    const existing = await this.events.findById(clubId, eventId);
    if (!existing) {
      throw new HttpError(404, "Event not found", {
        code: "not_found",
        details: { eventId },
      });
    }
    if (existing.status === "cancelled") {
      throw new HttpError(
        400,
        "Cancelled events cannot be updated",
        { code: "validation_error" },
      );
    }
    if (input.type) {
      this.assertType(input.type);
    }

    const window =
      input.startsAt || input.endsAt
        ? this.resolveWindow({
            startsAt: input.startsAt ?? String(existing.starts_at),
            endsAt:
              input.endsAt ??
              (input.startsAt ? undefined : String(existing.ends_at)),
          })
        : undefined;

    const updated = await this.events.update(clubId, eventId, {
      title: input.title,
      description: input.description,
      type: input.type,
      location: input.location,
      startsAt: window?.startsAt,
      endsAt: window?.endsAt,
      capacity: input.capacity,
    });
    if (!updated) {
      throw new HttpError(404, "Event not found", {
        code: "not_found",
        details: { eventId },
      });
    }

    await new EventOutboxWriter(this.db).append(
      createAcademyEvent(
        "updated",
        { eventId, changes: Object.keys(input) },
        domainEventMeta(clubId, actorId, eventId),
      ),
    );

    return toAcademyEvent(updated);
  }

  async cancel(
    clubId: string,
    actorId: string | undefined,
    eventId: string,
    reason?: string,
    correlationId?: string,
  ) {
    const existing = await this.events.findById(clubId, eventId);
    if (!existing) {
      throw new HttpError(404, "Event not found", {
        code: "not_found",
        details: { eventId },
      });
    }
    if (!CANCELLABLE.includes(existing.status)) {
      throw new HttpError(
        400,
        `Cannot cancel an event in status '${existing.status}'`,
        { code: "validation_error" },
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AcademyEventRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, eventId, {
        status: "cancelled",
        description: reason
          ? `${existing.description ?? ""}\nCancellation reason: ${reason}`.trim()
          : existing.description ?? undefined,
      });
      if (!row) {
        throw new HttpError(404, "Event not found", {
          code: "not_found",
          details: { eventId },
        });
      }

      await outbox.append(
        createAcademyEvent(
          "cancelled",
          { ...toAcademyEvent(row), reason },
          domainEventMeta(clubId, actorId, eventId, correlationId),
        ),
      );
      return row;
    });

    return toAcademyEvent(updated);
  }

  async registerParticipant(
    clubId: string,
    actorId: string | undefined,
    eventId: string,
    input: RegisterParticipantInput,
    correlationId?: string,
  ) {
    const event = await this.events.findById(clubId, eventId);
    if (!event) {
      throw new HttpError(404, "Event not found", {
        code: "not_found",
        details: { eventId },
      });
    }
    if (event.status === "cancelled" || event.status === "completed") {
      throw new HttpError(
        400,
        `Cannot register participants for a ${event.status} event`,
        { code: "validation_error" },
      );
    }

    let participantType: string;
    let participantId: string | undefined;
    let displayName: string | undefined;

    if (input.playerId) {
      const player = await this.players.findById(
        clubId,
        input.playerId,
      );
      if (!player) {
        throw playerNotFound(input.playerId);
      }
      participantType = "player";
      participantId = input.playerId;
    } else if (input.guardianId) {
      const guardian = await this.guardians.findById(
        clubId,
        input.guardianId,
      );
      if (!guardian) {
        throw guardianNotFound(input.guardianId);
      }
      participantType = "guardian";
      participantId = input.guardianId;
    } else if (input.name) {
      participantType = "guest";
      displayName = input.name;
    } else {
      throw new HttpError(
        400,
        "Provide a playerId, guardianId, or name",
        { code: "validation_error" },
      );
    }

    // Enforce capacity when configured.
    if (event.capacity !== null) {
      const count = await this.events.countParticipants(
        clubId,
        eventId,
      );
      const existing = participantId
        ? await this.events.listParticipants(clubId, eventId)
        : [];
      const already = existing.some(
        (p) =>
          p.participant_type === participantType &&
          p.participant_id === participantId,
      );
      if (!already && count >= event.capacity) {
        throw new HttpError(
          409,
          "Event is at capacity",
          { code: "conflict" },
        );
      }
    }

    const participant = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new AcademyEventRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.addParticipant({
          clubId,
          eventId,
          participantType,
          participantId,
          displayName,
        });

        await outbox.append(
          createAcademyEvent(
            "participantRegistered",
            toEventParticipant(row),
            domainEventMeta(clubId, actorId, eventId, correlationId),
          ),
        );
        return row;
      },
    );

    return toEventParticipant(participant);
  }

  async removeParticipant(
    clubId: string,
    actorId: string | undefined,
    eventId: string,
    participantId: string,
    correlationId?: string,
  ) {
    const event = await this.events.findById(clubId, eventId);
    if (!event) {
      throw new HttpError(404, "Event not found", {
        code: "not_found",
        details: { eventId },
      });
    }

    const removed = await this.events.removeParticipant(
      clubId,
      eventId,
      participantId,
    );
    if (!removed) {
      throw new HttpError(404, "Participant not found", {
        code: "not_found",
        details: { participantId },
      });
    }

    await new EventOutboxWriter(this.db).append(
      createAcademyEvent(
        "updated",
        { eventId, participantRemoved: participantId },
        domainEventMeta(clubId, actorId, eventId, correlationId),
      ),
    );

    return { removed: true };
  }
}

export async function getAcademyEventService(): Promise<AcademyEventService> {
  return new AcademyEventService(await getDatabaseClient());
}
