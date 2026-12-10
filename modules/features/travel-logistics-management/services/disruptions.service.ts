import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DisruptionsRepository,
  toDisruptions,
} from "../repositories/disruptions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  disruptionsNotFound,
  disruptionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDisruptionsEvent, disruptionsEventNames } from "../events/index.ts";
import {
  DISRUPTIONS_STATUSES,
  DISRUPTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DisruptionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDisruptionsInput {
  tripId: string;
  description: string;
  reportedAt?: string;
}

export interface UpdateDisruptionsInput {
  tripId?: string;
  description?: string;
  reportedAt?: string;
  status?: string;
}


export class DisruptionsService {
  private readonly repo: DisruptionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DisruptionsRepository(db);
  }

  async list(clubId: string, query: DisruptionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DISRUPTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown disruptions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDisruptions), total, page, limit);
  }

  async get(clubId: string, disruptionsId: string) {
    const row = await this.repo.findById(clubId, disruptionsId);
    if (!row) {
      throw disruptionsNotFound(disruptionsId);
    }
    return toDisruptions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDisruptionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DisruptionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        description: input.description,
        reportedAt: input.reportedAt,
      });

      await outbox.append(
        createDisruptionsEvent(
          "created",
          toDisruptions(row),
          domainEventMeta(clubId, actorId, "disruptions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDisruptions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    disruptionsId: string,
    fields: UpdateDisruptionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, disruptionsId);
    if (!existing) {
      throw disruptionsNotFound(disruptionsId);
    }

    if (fields.status !== undefined) {
      if (!DISRUPTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown disruptions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DISRUPTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw disruptionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DisruptionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, disruptionsId, {
        tripId: fields.tripId,
        description: fields.description,
        reportedAt: fields.reportedAt,
        status: fields.status,
      });
      if (!row) {
        throw disruptionsNotFound(disruptionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "disruptions",
        disruptionsId,
        correlationId,
      );
      const mapped = toDisruptions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDisruptionsEvent(
            fields.status as keyof typeof disruptionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDisruptionsEvent(
          "updated",
          { disruptionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDisruptions(updated);
  }

}

export async function getDisruptionsService(): Promise<DisruptionsService> {
  return new DisruptionsService(await getDatabaseClient());
}
