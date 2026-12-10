import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MeetingsRepository,
  toMeetings,
} from "../repositories/meetings.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  meetingsNotFound,
  meetingsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMeetingsEvent, meetingsEventNames } from "../events/index.ts";
import {
  MEETINGS_STATUSES,
  MEETINGS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MeetingsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMeetingsInput {
  title: string;
  startsAt?: string;
  endsAt?: string;
  location?: string;
  minutes?: string;
}

export interface UpdateMeetingsInput {
  title?: string;
  startsAt?: string;
  endsAt?: string;
  location?: string;
  minutes?: string;
  status?: string;
}


export class MeetingsService {
  private readonly repo: MeetingsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MeetingsRepository(db);
  }

  async list(clubId: string, query: MeetingsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MEETINGS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown meetings status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMeetings), total, page, limit);
  }

  async get(clubId: string, meetingsId: string) {
    const row = await this.repo.findById(clubId, meetingsId);
    if (!row) {
      throw meetingsNotFound(meetingsId);
    }
    return toMeetings(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMeetingsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MeetingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        location: input.location,
        minutes: input.minutes,
      });

      await outbox.append(
        createMeetingsEvent(
          "created",
          toMeetings(row),
          domainEventMeta(clubId, actorId, "meetings", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMeetings(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    meetingsId: string,
    fields: UpdateMeetingsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, meetingsId);
    if (!existing) {
      throw meetingsNotFound(meetingsId);
    }

    if (fields.status !== undefined) {
      if (!MEETINGS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown meetings status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MEETINGS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw meetingsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MeetingsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, meetingsId, {
        title: fields.title,
        startsAt: fields.startsAt,
        endsAt: fields.endsAt,
        location: fields.location,
        minutes: fields.minutes,
        status: fields.status,
      });
      if (!row) {
        throw meetingsNotFound(meetingsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "meetings",
        meetingsId,
        correlationId,
      );
      const mapped = toMeetings(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMeetingsEvent(
            fields.status as keyof typeof meetingsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMeetingsEvent(
          "updated",
          { meetingsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMeetings(updated);
  }

}

export async function getMeetingsService(): Promise<MeetingsService> {
  return new MeetingsService(await getDatabaseClient());
}
