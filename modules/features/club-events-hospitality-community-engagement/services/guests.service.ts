import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  GuestsRepository,
  toGuests,
} from "../repositories/guests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  guestsNotFound,
  guestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createGuestsEvent, guestsEventNames } from "../events/index.ts";
import {
  GUESTS_STATUSES,
  GUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface GuestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateGuestsInput {
  eventId: string;
  guestName: string;
  organisation?: string;
  invitedBy?: string;
}

export interface UpdateGuestsInput {
  eventId?: string;
  guestName?: string;
  organisation?: string;
  invitedBy?: string;
  status?: string;
}


export class GuestsService {
  private readonly repo: GuestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new GuestsRepository(db);
  }

  async list(clubId: string, query: GuestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !GUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown guests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toGuests), total, page, limit);
  }

  async get(clubId: string, guestsId: string) {
    const row = await this.repo.findById(clubId, guestsId);
    if (!row) {
      throw guestsNotFound(guestsId);
    }
    return toGuests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateGuestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new GuestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        guestName: input.guestName,
        organisation: input.organisation,
        invitedBy: input.invitedBy,
      });

      await outbox.append(
        createGuestsEvent(
          "created",
          toGuests(row),
          domainEventMeta(clubId, actorId, "guests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toGuests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    guestsId: string,
    fields: UpdateGuestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, guestsId);
    if (!existing) {
      throw guestsNotFound(guestsId);
    }

    if (fields.status !== undefined) {
      if (!GUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown guests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          GUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw guestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new GuestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, guestsId, {
        eventId: fields.eventId,
        guestName: fields.guestName,
        organisation: fields.organisation,
        invitedBy: fields.invitedBy,
        status: fields.status,
      });
      if (!row) {
        throw guestsNotFound(guestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "guests",
        guestsId,
        correlationId,
      );
      const mapped = toGuests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createGuestsEvent(
            fields.status as keyof typeof guestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createGuestsEvent(
          "updated",
          { guestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toGuests(updated);
  }

}

export async function getGuestsService(): Promise<GuestsService> {
  return new GuestsService(await getDatabaseClient());
}
