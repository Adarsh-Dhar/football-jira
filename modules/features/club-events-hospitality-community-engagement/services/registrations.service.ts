import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RegistrationsRepository,
  toRegistrations,
} from "../repositories/registrations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  registrationsNotFound,
  registrationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRegistrationsEvent, registrationsEventNames } from "../events/index.ts";
import {
  REGISTRATIONS_STATUSES,
  REGISTRATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RegistrationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRegistrationsInput {
  eventId: string;
  attendeeName: string;
  attendeeType?: string;
}

export interface UpdateRegistrationsInput {
  eventId?: string;
  attendeeName?: string;
  attendeeType?: string;
  status?: string;
}


export class RegistrationsService {
  private readonly repo: RegistrationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RegistrationsRepository(db);
  }

  async list(clubId: string, query: RegistrationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REGISTRATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown registrations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRegistrations), total, page, limit);
  }

  async get(clubId: string, registrationsId: string) {
    const row = await this.repo.findById(clubId, registrationsId);
    if (!row) {
      throw registrationsNotFound(registrationsId);
    }
    return toRegistrations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRegistrationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        attendeeName: input.attendeeName,
        attendeeType: input.attendeeType,
      });

      await outbox.append(
        createRegistrationsEvent(
          "created",
          toRegistrations(row),
          domainEventMeta(clubId, actorId, "registrations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRegistrations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    registrationsId: string,
    fields: UpdateRegistrationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, registrationsId);
    if (!existing) {
      throw registrationsNotFound(registrationsId);
    }

    if (fields.status !== undefined) {
      if (!REGISTRATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown registrations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          REGISTRATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw registrationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, registrationsId, {
        eventId: fields.eventId,
        attendeeName: fields.attendeeName,
        attendeeType: fields.attendeeType,
        status: fields.status,
      });
      if (!row) {
        throw registrationsNotFound(registrationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "registrations",
        registrationsId,
        correlationId,
      );
      const mapped = toRegistrations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRegistrationsEvent(
            fields.status as keyof typeof registrationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRegistrationsEvent(
          "updated",
          { registrationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRegistrations(updated);
  }

}

export async function getRegistrationsService(): Promise<RegistrationsService> {
  return new RegistrationsService(await getDatabaseClient());
}
