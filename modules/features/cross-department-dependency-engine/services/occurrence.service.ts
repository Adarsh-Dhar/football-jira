import type { SqlClient } from "../database/index.ts";
import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import {
  occurrenceNotFound,
  occurrenceUnknownEventType,
} from "../errors/index.ts";
import { createOccurrenceEvent } from "../events/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  OccurrenceRepository,
  toOccurrence,
} from "../repositories/occurrence.repository.ts";
import { EventTypeRepository } from "../repositories/event-type.repository.ts";
import { domainEventMeta } from "./domain-events.ts";

export interface OccurrenceListQuery {
  status?: string;
  eventTypeId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateOccurrenceInput {
  title: string;
  eventTypeId?: string;
  subjectId?: string;
  occurredAt?: string;
}

export interface UpdateOccurrenceInput {
  title?: string;
  eventTypeId?: string;
  subjectId?: string;
  occurredAt?: string;
}

export class OccurrenceService {
  private readonly occurrences: OccurrenceRepository;
  private readonly eventTypes: EventTypeRepository;

  constructor(private readonly db: SqlClient) {
    this.occurrences = new OccurrenceRepository(db);
    this.eventTypes = new EventTypeRepository(db);
  }

  private async assertEventTypeExists(
    clubId: string,
    eventTypeId: string,
  ): Promise<void> {
    const eventType = await this.eventTypes.findById(
      clubId,
      eventTypeId,
    );
    if (!eventType) {
      throw occurrenceUnknownEventType(eventTypeId);
    }
  }

  async list(clubId: string, query: OccurrenceListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.occurrences.list(clubId, {
      status: query.status,
      eventTypeId: query.eventTypeId,
      page,
      limit: pageSize,
    });

    return {
      data: rows.map(toOccurrence),
      meta: { total, page, pageSize },
    };
  }

  async get(clubId: string, occurrenceId: string) {
    const row = await this.occurrences.findById(clubId, occurrenceId);
    if (!row) {
      throw occurrenceNotFound(occurrenceId);
    }
    return toOccurrence(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOccurrenceInput,
    correlationId?: string,
  ) {
    if (input.eventTypeId) {
      await this.assertEventTypeExists(clubId, input.eventTypeId);
    }

    const row = await this.occurrences.create({
      clubId,
      title: input.title,
      eventTypeId: input.eventTypeId,
      subjectId: input.subjectId,
      occurredAt: input.occurredAt,
    });

    await new EventOutboxWriter(this.db).append(
      createOccurrenceEvent(
        "received",
        toOccurrence(row),
        domainEventMeta(
          clubId,
          actorId,
          "occurrence",
          row.id,
          correlationId,
        ),
      ),
    );

    return toOccurrence(row);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    occurrenceId: string,
    fields: UpdateOccurrenceInput,
    correlationId?: string,
  ) {
    const existing = await this.occurrences.findById(
      clubId,
      occurrenceId,
    );
    if (!existing) {
      throw occurrenceNotFound(occurrenceId);
    }

    if (fields.eventTypeId) {
      await this.assertEventTypeExists(clubId, fields.eventTypeId);
    }

    const updated = await this.occurrences.update(
      clubId,
      occurrenceId,
      {
        title: fields.title,
        eventTypeId: fields.eventTypeId,
        subjectId: fields.subjectId,
        occurredAt: fields.occurredAt,
      },
    );
    if (!updated) {
      throw occurrenceNotFound(occurrenceId);
    }

    await new EventOutboxWriter(this.db).append(
      createOccurrenceEvent(
        "updated",
        { occurrenceId, changes: Object.keys(fields) },
        domainEventMeta(
          clubId,
          actorId,
          "occurrence",
          occurrenceId,
          correlationId,
        ),
      ),
    );

    return toOccurrence(updated);
  }

  /**
   * Dispatch due occurrences (status received -> dispatched).
   * Each transition and its outbox event commit in one
   * transaction. Returns the number dispatched.
   */
  async dispatchPending(
    clubId: string,
    limit = 100,
  ): Promise<number> {
    const pending = await this.occurrences.listPendingDispatch(
      clubId,
      new Date().toISOString(),
      limit,
    );

    let dispatched = 0;
    for (const row of pending) {
      await withTransaction(this.db, async (tx) => {
        const repo = new OccurrenceRepository(tx);
        const outbox = new EventOutboxWriter(tx);

        const updated = await repo.update(clubId, row.id, {
          status: "dispatched",
        });
        if (!updated || updated.status !== "dispatched") {
          return;
        }

        await outbox.append(
          createOccurrenceEvent(
            "dispatched",
            { occurrenceId: row.id },
            domainEventMeta(
              clubId,
              undefined,
              "occurrence",
              row.id,
            ),
          ),
        );
        dispatched += 1;
      });
    }

    return dispatched;
  }

  /**
   * Requeue failed occurrences (status failed -> received) so
   * the next dispatch pass retries them.
   */
  async retryFailed(
    clubId: string,
    limit = 100,
  ): Promise<number> {
    const failed = await this.occurrences.listFailed(
      clubId,
      limit,
    );

    let retried = 0;
    for (const row of failed) {
      await withTransaction(this.db, async (tx) => {
        const repo = new OccurrenceRepository(tx);
        const outbox = new EventOutboxWriter(tx);

        const updated = await repo.update(clubId, row.id, {
          status: "received",
        });
        if (!updated || updated.status !== "received") {
          return;
        }

        await outbox.append(
          createOccurrenceEvent(
            "retried",
            { occurrenceId: row.id },
            domainEventMeta(
              clubId,
              undefined,
              "occurrence",
              row.id,
            ),
          ),
        );
        retried += 1;
      });
    }

    return retried;
  }
}

let instance: OccurrenceService | null = null;

export async function getOccurrenceService(): Promise<OccurrenceService> {
  instance ??= new OccurrenceService(await getDatabaseClient());
  return instance;
}
