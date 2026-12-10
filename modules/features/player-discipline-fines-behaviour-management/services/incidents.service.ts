import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  IncidentsRepository,
  toIncidents,
} from "../repositories/incidents.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  incidentsNotFound,
  incidentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createIncidentsEvent, incidentsEventNames } from "../events/index.ts";
import {
  INCIDENTS_STATUSES,
  INCIDENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface IncidentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateIncidentsInput {
  playerId: string;
  categoryId: string;
  occurredOn: string;
  description?: string;
}

export interface UpdateIncidentsInput {
  playerId?: string;
  categoryId?: string;
  occurredOn?: string;
  description?: string;
  status?: string;
}


export class IncidentsService {
  private readonly repo: IncidentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new IncidentsRepository(db);
  }

  async list(clubId: string, query: IncidentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INCIDENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown incidents status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toIncidents), total, page, limit);
  }

  async get(clubId: string, incidentsId: string) {
    const row = await this.repo.findById(clubId, incidentsId);
    if (!row) {
      throw incidentsNotFound(incidentsId);
    }
    return toIncidents(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateIncidentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new IncidentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        categoryId: input.categoryId,
        occurredOn: input.occurredOn,
        description: input.description,
      });

      await outbox.append(
        createIncidentsEvent(
          "created",
          toIncidents(row),
          domainEventMeta(clubId, actorId, "incidents", row.id, correlationId),
        ),
      );
      return row;
    });

    return toIncidents(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    incidentsId: string,
    fields: UpdateIncidentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, incidentsId);
    if (!existing) {
      throw incidentsNotFound(incidentsId);
    }

    if (fields.status !== undefined) {
      if (!INCIDENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown incidents status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          INCIDENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw incidentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new IncidentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, incidentsId, {
        playerId: fields.playerId,
        categoryId: fields.categoryId,
        occurredOn: fields.occurredOn,
        description: fields.description,
        status: fields.status,
      });
      if (!row) {
        throw incidentsNotFound(incidentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "incidents",
        incidentsId,
        correlationId,
      );
      const mapped = toIncidents(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createIncidentsEvent(
            fields.status as keyof typeof incidentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createIncidentsEvent(
          "updated",
          { incidentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toIncidents(updated);
  }

}

export async function getIncidentsService(): Promise<IncidentsService> {
  return new IncidentsService(await getDatabaseClient());
}
