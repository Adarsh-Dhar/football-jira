import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EventsRepository,
  toEvents,
} from "../repositories/events.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  eventsNotFound,
  eventsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createEventsEvent, eventsEventNames } from "../events/index.ts";
import {
  EVENTS_STATUSES,
  EVENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface EventsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateEventsInput {
  title: string;
  eventType: string;
  startsAt: string;
  venue?: string;
  description?: string;
}

export interface UpdateEventsInput {
  title?: string;
  eventType?: string;
  startsAt?: string;
  venue?: string;
  description?: string;
  status?: string;
}


export class EventsService {
  private readonly repo: EventsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new EventsRepository(db);
  }

  async list(clubId: string, query: EventsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !EVENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown events status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toEvents), total, page, limit);
  }

  async get(clubId: string, eventsId: string) {
    const row = await this.repo.findById(clubId, eventsId);
    if (!row) {
      throw eventsNotFound(eventsId);
    }
    return toEvents(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEventsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new EventsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        eventType: input.eventType,
        startsAt: input.startsAt,
        venue: input.venue,
        description: input.description,
      });

      await outbox.append(
        createEventsEvent(
          "created",
          toEvents(row),
          domainEventMeta(clubId, actorId, "events", row.id, correlationId),
        ),
      );
      return row;
    });

    return toEvents(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    eventsId: string,
    fields: UpdateEventsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, eventsId);
    if (!existing) {
      throw eventsNotFound(eventsId);
    }

    if (fields.status !== undefined) {
      if (!EVENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown events status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          EVENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw eventsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EventsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, eventsId, {
        title: fields.title,
        eventType: fields.eventType,
        startsAt: fields.startsAt,
        venue: fields.venue,
        description: fields.description,
        status: fields.status,
      });
      if (!row) {
        throw eventsNotFound(eventsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "events",
        eventsId,
        correlationId,
      );
      const mapped = toEvents(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createEventsEvent(
            fields.status as keyof typeof eventsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createEventsEvent(
          "updated",
          { eventsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toEvents(updated);
  }

}

export async function getEventsService(): Promise<EventsService> {
  return new EventsService(await getDatabaseClient());
}
