import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/index.ts";
import {
  calendarEventNotFound,
  invalidCalendarEventTransition,
  invalidCalendarEventWindow,
} from "../errors/index.ts";
import { createCalendarEvent } from "../events/index.ts";
import {
  CalendarEventRepository,
  toCalendarEvent,
} from "../repositories/calendar-events.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type { PageQuery, PageResult } from "../types/index.ts";
import { pageMeta } from "../types/index.ts";

export const CALENDAR_EVENT_STATUSES = [
  "scheduled",
  "cancelled",
  "completed",
] as const;

export type CalendarEventStatus =
  (typeof CALENDAR_EVENT_STATUSES)[number];

const TRANSITIONS: Record<CalendarEventStatus, CalendarEventStatus[]> =
  {
    scheduled: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
  };

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  eventId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "calendar_event",
    aggregateId: eventId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export interface CalendarEventListQuery extends PageQuery {
  status?: string;
  from?: string;
  to?: string;
}

export interface CreateCalendarEventInput {
  title: string;
  startsAt: string;
  endsAt?: string;
  moduleRef?: string;
  location?: string;
}

export interface UpdateCalendarEventInput
  extends Partial<CreateCalendarEventInput> {
  status?: string;
}

export class CalendarEventService {
  private readonly events: CalendarEventRepository;

  constructor(private readonly db: SqlClient) {
    this.events = new CalendarEventRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !CALENDAR_EVENT_STATUSES.includes(
        status as CalendarEventStatus,
      )
    ) {
      throw invalidCalendarEventTransition("unknown", status);
    }
  }

  private resolveWindow(input: {
    startsAt: string;
    endsAt?: string;
  }): { startsAt: string; endsAt?: string } {
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw invalidCalendarEventWindow("Invalid startsAt timestamp");
    }
    if (!input.endsAt) {
      return { startsAt: startsAt.toISOString() };
    }
    const endsAt = new Date(input.endsAt);
    if (Number.isNaN(endsAt.getTime())) {
      throw invalidCalendarEventWindow("Invalid endsAt timestamp");
    }
    if (endsAt <= startsAt) {
      throw invalidCalendarEventWindow(
        "endsAt must be after startsAt",
      );
    }
    return {
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
    };
  }

  async list(
    clubId: string,
    query: CalendarEventListQuery,
  ): Promise<
    PageResult<ReturnType<typeof toCalendarEvent>>
  > {
    if (query.status) {
      this.assertStatus(query.status);
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const { rows, total } = await this.events.list(clubId, {
      status: query.status,
      from: query.from,
      to: query.to,
      page,
      pageSize,
    });

    return {
      data: rows.map(toCalendarEvent),
      meta: pageMeta(total, page, pageSize),
    };
  }

  async get(clubId: string, eventId: string) {
    const row = await this.events.findById(clubId, eventId);
    if (!row) {
      throw calendarEventNotFound(eventId);
    }
    return toCalendarEvent(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCalendarEventInput,
    correlationId?: string,
  ) {
    const window = this.resolveWindow(input);

    const event = await withTransaction(this.db, async (tx) => {
      const repo = new CalendarEventRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        startsAt: window.startsAt,
        endsAt: window.endsAt,
        moduleRef: input.moduleRef,
        location: input.location,
      });

      await outbox.append(
        createCalendarEvent(
          "created",
          toCalendarEvent(row),
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toCalendarEvent(event);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    eventId: string,
    input: UpdateCalendarEventInput,
    correlationId?: string,
  ) {
    const existing = await this.events.findById(clubId, eventId);
    if (!existing) {
      throw calendarEventNotFound(eventId);
    }

    const from = existing.status as CalendarEventStatus;
    let eventKey: "updated" | "completed" | "cancelled" = "updated";

    if (input.status !== undefined) {
      this.assertStatus(input.status);
      const to = input.status as CalendarEventStatus;
      if (to !== from) {
        if (!TRANSITIONS[from].includes(to)) {
          throw invalidCalendarEventTransition(from, to);
        }
        eventKey =
          to === "completed"
            ? "completed"
            : to === "cancelled"
              ? "cancelled"
              : "updated";
      }
    } else if (from !== "scheduled") {
      throw invalidCalendarEventTransition(from);
    }

    const window =
      input.startsAt !== undefined || input.endsAt !== undefined
        ? this.resolveWindow({
            startsAt:
              input.startsAt ?? String(existing.starts_at),
            endsAt:
              input.endsAt !== undefined
                ? (input.endsAt ?? undefined)
                : existing.ends_at
                  ? String(existing.ends_at)
                  : undefined,
          })
        : undefined;

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CalendarEventRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, eventId, {
        title: input.title,
        startsAt: window?.startsAt,
        endsAt:
          window === undefined
            ? undefined
            : (window.endsAt ?? null),
        moduleRef: input.moduleRef,
        location: input.location,
        status: input.status,
      });
      if (!row) {
        throw calendarEventNotFound(eventId);
      }

      await outbox.append(
        createCalendarEvent(
          eventKey,
          {
            ...toCalendarEvent(row),
            previousStatus: from,
          },
          domainEventMeta(clubId, actorId, eventId, correlationId),
        ),
      );
      return row;
    });

    return toCalendarEvent(updated);
  }
}

export async function getCalendarEventService(): Promise<CalendarEventService> {
  return new CalendarEventService(await getDatabaseClient());
}
