import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EventReportsRepository,
  toEventReports,
} from "../repositories/event-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  eventReportsNotFound,
  eventReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createEventReportsEvent, eventReportsEventNames } from "../events/index.ts";
import {
  EVENT_REPORTS_STATUSES,
  EVENT_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface EventReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateEventReportsInput {
  eventId: string;
  title: string;
  summary?: string;
}

export interface UpdateEventReportsInput {
  eventId?: string;
  title?: string;
  summary?: string;
  status?: string;
}


export class EventReportsService {
  private readonly repo: EventReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new EventReportsRepository(db);
  }

  async list(clubId: string, query: EventReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !EVENT_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown event-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toEventReports), total, page, limit);
  }

  async get(clubId: string, event_reportsId: string) {
    const row = await this.repo.findById(clubId, event_reportsId);
    if (!row) {
      throw eventReportsNotFound(event_reportsId);
    }
    return toEventReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEventReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new EventReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        title: input.title,
        summary: input.summary,
      });

      await outbox.append(
        createEventReportsEvent(
          "created",
          toEventReports(row),
          domainEventMeta(clubId, actorId, "event_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toEventReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    event_reportsId: string,
    fields: UpdateEventReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, event_reportsId);
    if (!existing) {
      throw eventReportsNotFound(event_reportsId);
    }

    if (fields.status !== undefined) {
      if (!EVENT_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown event-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          EVENT_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw eventReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EventReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, event_reportsId, {
        eventId: fields.eventId,
        title: fields.title,
        summary: fields.summary,
        status: fields.status,
      });
      if (!row) {
        throw eventReportsNotFound(event_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "event_reports",
        event_reportsId,
        correlationId,
      );
      const mapped = toEventReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createEventReportsEvent(
            fields.status as keyof typeof eventReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createEventReportsEvent(
          "updated",
          { event_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toEventReports(updated);
  }

}

export async function getEventReportsService(): Promise<EventReportsService> {
  return new EventReportsService(await getDatabaseClient());
}
