import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CalendarEntriesRepository,
  toCalendarEntries,
} from "../repositories/calendar-entries.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  calendarEntriesNotFound,
  calendarEntriesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCalendarEntriesEvent, calendarEntriesEventNames } from "../events/index.ts";
import {
  CALENDAR_ENTRIES_STATUSES,
  CALENDAR_ENTRIES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CalendarEntriesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCalendarEntriesInput {
  title: string;
  seasonId?: string;
  entryType?: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateCalendarEntriesInput {
  title?: string;
  seasonId?: string;
  entryType?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class CalendarEntriesService {
  private readonly repo: CalendarEntriesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CalendarEntriesRepository(db);
  }

  async list(clubId: string, query: CalendarEntriesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CALENDAR_ENTRIES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown calendar-entries status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCalendarEntries), total, page, limit);
  }

  async get(clubId: string, calendar_entriesId: string) {
    const row = await this.repo.findById(clubId, calendar_entriesId);
    if (!row) {
      throw calendarEntriesNotFound(calendar_entriesId);
    }
    return toCalendarEntries(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCalendarEntriesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CalendarEntriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        seasonId: input.seasonId,
        entryType: input.entryType,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createCalendarEntriesEvent(
          "created",
          toCalendarEntries(row),
          domainEventMeta(clubId, actorId, "calendar_entries", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCalendarEntries(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    calendar_entriesId: string,
    fields: UpdateCalendarEntriesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, calendar_entriesId);
    if (!existing) {
      throw calendarEntriesNotFound(calendar_entriesId);
    }

    if (fields.status !== undefined) {
      if (!CALENDAR_ENTRIES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown calendar-entries status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CALENDAR_ENTRIES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw calendarEntriesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CalendarEntriesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, calendar_entriesId, {
        title: fields.title,
        seasonId: fields.seasonId,
        entryType: fields.entryType,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw calendarEntriesNotFound(calendar_entriesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "calendar_entries",
        calendar_entriesId,
        correlationId,
      );
      const mapped = toCalendarEntries(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCalendarEntriesEvent(
            fields.status as keyof typeof calendarEntriesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCalendarEntriesEvent(
          "updated",
          { calendar_entriesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCalendarEntries(updated);
  }

}

export async function getCalendarEntriesService(): Promise<CalendarEntriesService> {
  return new CalendarEntriesService(await getDatabaseClient());
}
