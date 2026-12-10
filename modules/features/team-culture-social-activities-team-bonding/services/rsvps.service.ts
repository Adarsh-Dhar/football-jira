import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RsvpsRepository,
  toRsvps,
} from "../repositories/rsvps.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  rsvpsNotFound,
  rsvpsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRsvpsEvent, rsvpsEventNames } from "../events/index.ts";
import {
  RSVPS_STATUSES,
  RSVPS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RsvpsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRsvpsInput {
  eventId: string;
  personId: string;
}

export interface UpdateRsvpsInput {
  eventId?: string;
  personId?: string;
  status?: string;
}


export class RsvpsService {
  private readonly repo: RsvpsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RsvpsRepository(db);
  }

  async list(clubId: string, query: RsvpsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RSVPS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown rsvps status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRsvps), total, page, limit);
  }

  async get(clubId: string, rsvpsId: string) {
    const row = await this.repo.findById(clubId, rsvpsId);
    if (!row) {
      throw rsvpsNotFound(rsvpsId);
    }
    return toRsvps(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRsvpsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RsvpsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        personId: input.personId,
      });

      await outbox.append(
        createRsvpsEvent(
          "created",
          toRsvps(row),
          domainEventMeta(clubId, actorId, "rsvps", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRsvps(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    rsvpsId: string,
    fields: UpdateRsvpsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, rsvpsId);
    if (!existing) {
      throw rsvpsNotFound(rsvpsId);
    }

    if (fields.status !== undefined) {
      if (!RSVPS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown rsvps status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RSVPS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw rsvpsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RsvpsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, rsvpsId, {
        eventId: fields.eventId,
        personId: fields.personId,
        status: fields.status,
      });
      if (!row) {
        throw rsvpsNotFound(rsvpsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "rsvps",
        rsvpsId,
        correlationId,
      );
      const mapped = toRsvps(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRsvpsEvent(
            fields.status as keyof typeof rsvpsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRsvpsEvent(
          "updated",
          { rsvpsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRsvps(updated);
  }

}

export async function getRsvpsService(): Promise<RsvpsService> {
  return new RsvpsService(await getDatabaseClient());
}
