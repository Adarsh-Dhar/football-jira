import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ContentCalendarRepository,
  toContentCalendar,
} from "../repositories/content-calendar.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  contentCalendarNotFound,
  contentCalendarInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createContentCalendarEvent, contentCalendarEventNames } from "../events/index.ts";
import {
  CONTENT_CALENDAR_STATUSES,
  CONTENT_CALENDAR_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ContentCalendarListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateContentCalendarInput {
  title: string;
  platform: string;
  scheduledAt?: string;
  playerId?: string;
}

export interface UpdateContentCalendarInput {
  title?: string;
  platform?: string;
  scheduledAt?: string;
  playerId?: string;
  status?: string;
}


export class ContentCalendarService {
  private readonly repo: ContentCalendarRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ContentCalendarRepository(db);
  }

  async list(clubId: string, query: ContentCalendarListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CONTENT_CALENDAR_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown content-calendar status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toContentCalendar), total, page, limit);
  }

  async get(clubId: string, content_calendarId: string) {
    const row = await this.repo.findById(clubId, content_calendarId);
    if (!row) {
      throw contentCalendarNotFound(content_calendarId);
    }
    return toContentCalendar(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateContentCalendarInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ContentCalendarRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        platform: input.platform,
        scheduledAt: input.scheduledAt,
        playerId: input.playerId,
      });

      await outbox.append(
        createContentCalendarEvent(
          "created",
          toContentCalendar(row),
          domainEventMeta(clubId, actorId, "content_calendar", row.id, correlationId),
        ),
      );
      return row;
    });

    return toContentCalendar(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    content_calendarId: string,
    fields: UpdateContentCalendarInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, content_calendarId);
    if (!existing) {
      throw contentCalendarNotFound(content_calendarId);
    }

    if (fields.status !== undefined) {
      if (!CONTENT_CALENDAR_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown content-calendar status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CONTENT_CALENDAR_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw contentCalendarInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContentCalendarRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, content_calendarId, {
        title: fields.title,
        platform: fields.platform,
        scheduledAt: fields.scheduledAt,
        playerId: fields.playerId,
        status: fields.status,
      });
      if (!row) {
        throw contentCalendarNotFound(content_calendarId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "content_calendar",
        content_calendarId,
        correlationId,
      );
      const mapped = toContentCalendar(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createContentCalendarEvent(
            fields.status as keyof typeof contentCalendarEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createContentCalendarEvent(
          "updated",
          { content_calendarId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toContentCalendar(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    content_calendarId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      content_calendarId,
      "approved",
      correlationId,
    );
  }
  /** reject -> approved */
  async reject(
    clubId: string,
    actorId: string | undefined,
    content_calendarId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      content_calendarId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    content_calendarId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, content_calendarId);
    if (!existing) {
      throw contentCalendarNotFound(content_calendarId);
    }
    if (
      !isValidTransition(
        CONTENT_CALENDAR_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw contentCalendarInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ContentCalendarRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, content_calendarId, {
        status: targetStatus,
      });
      if (!row) {
        throw contentCalendarNotFound(content_calendarId);
      }

      await outbox.append(
        createContentCalendarEvent(
          targetStatus as keyof typeof contentCalendarEventNames,
          toContentCalendar(row),
          domainEventMeta(
            clubId,
            actorId,
            "content_calendar",
            content_calendarId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toContentCalendar(updated);
  }

}

export async function getContentCalendarService(): Promise<ContentCalendarService> {
  return new ContentCalendarService(await getDatabaseClient());
}
