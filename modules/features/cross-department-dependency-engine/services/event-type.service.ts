import type { SqlClient } from "../database/index.ts";
import {
  getDatabaseClient,
} from "../database/index.ts";
import {
  eventTypeInUse,
  eventTypeInvalidStatus,
  eventTypeNotFound,
} from "../errors/index.ts";
import {
  EVENT_TYPE_STATUSES,
  type EventTypeStatus,
} from "../types/index.ts";
import { canTransitionEventType } from "../utils/index.ts";
import { createEventTypeEvent } from "../events/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  EventTypeRepository,
  toEventType,
} from "../repositories/event-type.repository.ts";
import { domainEventMeta } from "./domain-events.ts";

export interface EventTypeListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateEventTypeInput {
  title: string;
  eventKey?: string;
  sourceModule?: string;
}

export interface UpdateEventTypeInput {
  title?: string;
  eventKey?: string;
  sourceModule?: string;
  status?: string;
}

function assertStatus(status: string): EventTypeStatus {
  if (
    !EVENT_TYPE_STATUSES.includes(status as EventTypeStatus)
  ) {
    throw eventTypeInvalidStatus({ status });
  }
  return status as EventTypeStatus;
}

export class EventTypeService {
  private readonly eventTypes: EventTypeRepository;

  constructor(private readonly db: SqlClient) {
    this.eventTypes = new EventTypeRepository(db);
  }

  async list(clubId: string, query: EventTypeListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.eventTypes.list(clubId, {
      status: query.status,
      page,
      limit: pageSize,
    });

    return {
      data: rows.map(toEventType),
      meta: { total, page, pageSize },
    };
  }

  async get(clubId: string, eventTypeId: string) {
    const row = await this.eventTypes.findById(clubId, eventTypeId);
    if (!row) {
      throw eventTypeNotFound(eventTypeId);
    }
    return toEventType(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEventTypeInput,
    correlationId?: string,
  ) {
    const row = await this.eventTypes.create({
      clubId,
      title: input.title,
      eventKey: input.eventKey,
      sourceModule: input.sourceModule,
    });

    await new EventOutboxWriter(this.db).append(
      createEventTypeEvent(
        "created",
        toEventType(row),
        domainEventMeta(
          clubId,
          actorId,
          "event_type",
          row.id,
          correlationId,
        ),
      ),
    );

    return toEventType(row);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    eventTypeId: string,
    fields: UpdateEventTypeInput,
    correlationId?: string,
  ) {
    const existing = await this.eventTypes.findById(
      clubId,
      eventTypeId,
    );
    if (!existing) {
      throw eventTypeNotFound(eventTypeId);
    }

    const fromStatus = existing.status as EventTypeStatus;
    const statusChanged =
      fields.status !== undefined &&
      fields.status !== existing.status;

    if (statusChanged) {
      const toStatus = assertStatus(fields.status as string);
      if (!canTransitionEventType(fromStatus, toStatus)) {
        throw eventTypeInvalidStatus({
          from: fromStatus,
          to: toStatus,
        });
      }

      // Retiring an event type that still drives active
      // dependency rules would silently break dispatch.
      if (toStatus === "retired") {
        const activeRules =
          await this.eventTypes.countActiveRulesForEventType(
            clubId,
            eventTypeId,
          );
        if (activeRules > 0) {
          throw eventTypeInUse(eventTypeId);
        }
      }
    }

    const updated = await this.eventTypes.update(
      clubId,
      eventTypeId,
      {
        title: fields.title,
        eventKey: fields.eventKey,
        sourceModule: fields.sourceModule,
        status: fields.status,
      },
    );
    if (!updated) {
      throw eventTypeNotFound(eventTypeId);
    }

    const meta = domainEventMeta(
      clubId,
      actorId,
      "event_type",
      eventTypeId,
      correlationId,
    );

    await new EventOutboxWriter(this.db).append(
      statusChanged
        ? createEventTypeEvent(
            "statusChanged",
            {
              eventTypeId,
              from: fromStatus,
              to: fields.status,
            },
            meta,
          )
        : createEventTypeEvent(
            "updated",
            { eventTypeId, changes: Object.keys(fields) },
            meta,
          ),
    );

    return toEventType(updated);
  }
}

let instance: EventTypeService | null = null;

export async function getEventTypeService(): Promise<EventTypeService> {
  instance ??= new EventTypeService(await getDatabaseClient());
  return instance;
}
