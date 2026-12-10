import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadCalendarRepository,
  toSquadCalendar,
} from "../repositories/calendar.repository.ts";
import { SquadPlayerRepository } from "../repositories/player.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  calendarNotFound,
  calendarInvalidRange,
  calendarPlayerNotFound,
} from "../errors/index.ts";
import { createCalendarEvent } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface SquadCalendarListQuery {
  page?: number;
  pageSize?: number;
}

export interface CreateSquadCalendarInput {
  playerId: string;
  title: string;
  startsAt?: string;
}

export interface UpdateSquadCalendarInput {
  title?: string;
  startsAt?: string;
}

function assertValidInstant(value?: string) {
  if (value === undefined) {
    return;
  }
  if (Number.isNaN(new Date(value).getTime())) {
    throw calendarInvalidRange({ startsAt: value });
  }
}

export class SquadCalendarService {
  private readonly calendars: SquadCalendarRepository;
  private readonly players: SquadPlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.calendars = new SquadCalendarRepository(db);
    this.players = new SquadPlayerRepository(db);
  }

  async list(clubId: string, query: SquadCalendarListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.calendars.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(
      rows.map(toSquadCalendar),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, entryId: string) {
    const row = await this.calendars.findById(clubId, entryId);
    if (!row) {
      throw calendarNotFound(entryId);
    }
    return toSquadCalendar(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSquadCalendarInput,
    correlationId?: string,
  ) {
    assertValidInstant(input.startsAt);

    const player = await this.players.findById(clubId, input.playerId);
    if (!player) {
      throw calendarPlayerNotFound(input.playerId);
    }

    const entry = await this.calendars.create({
      clubId,
      playerId: input.playerId,
      title: input.title,
      startsAt: input.startsAt,
    });

    await new EventOutboxWriter(this.db).append(
      createCalendarEvent(
        "created",
        toSquadCalendar(entry),
        domainEventMeta(
          clubId,
          actorId,
          "calendar",
          entry.id,
          correlationId,
        ),
      ),
    );

    return toSquadCalendar(entry);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    entryId: string,
    fields: UpdateSquadCalendarInput,
  ) {
    const existing = await this.calendars.findById(clubId, entryId);
    if (!existing) {
      throw calendarNotFound(entryId);
    }

    assertValidInstant(fields.startsAt);

    const updated = await this.calendars.update(clubId, entryId, {
      title: fields.title,
      startsAt: fields.startsAt,
    });
    if (!updated) {
      throw calendarNotFound(entryId);
    }

    await new EventOutboxWriter(this.db).append(
      createCalendarEvent(
        "updated",
        { entryId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "calendar", entryId),
      ),
    );

    return toSquadCalendar(updated);
  }
}

export async function getSquadCalendarService(): Promise<SquadCalendarService> {
  return new SquadCalendarService(await getDatabaseClient());
}
