import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InitiativesRepository,
  toInitiatives,
} from "../repositories/initiatives.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  initiativesNotFound,
  initiativesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createInitiativesEvent, initiativesEventNames } from "../events/index.ts";
import {
  INITIATIVES_STATUSES,
  INITIATIVES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface InitiativesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateInitiativesInput {
  title: string;
  seasonId?: string;
  ownerId?: string;
  dueOn?: string;
}

export interface UpdateInitiativesInput {
  title?: string;
  seasonId?: string;
  ownerId?: string;
  dueOn?: string;
  status?: string;
}


export class InitiativesService {
  private readonly repo: InitiativesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new InitiativesRepository(db);
  }

  async list(clubId: string, query: InitiativesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INITIATIVES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown initiatives status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toInitiatives), total, page, limit);
  }

  async get(clubId: string, initiativesId: string) {
    const row = await this.repo.findById(clubId, initiativesId);
    if (!row) {
      throw initiativesNotFound(initiativesId);
    }
    return toInitiatives(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateInitiativesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new InitiativesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        seasonId: input.seasonId,
        ownerId: input.ownerId,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createInitiativesEvent(
          "created",
          toInitiatives(row),
          domainEventMeta(clubId, actorId, "initiatives", row.id, correlationId),
        ),
      );
      return row;
    });

    return toInitiatives(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    initiativesId: string,
    fields: UpdateInitiativesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, initiativesId);
    if (!existing) {
      throw initiativesNotFound(initiativesId);
    }

    if (fields.status !== undefined) {
      if (!INITIATIVES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown initiatives status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          INITIATIVES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw initiativesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new InitiativesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, initiativesId, {
        title: fields.title,
        seasonId: fields.seasonId,
        ownerId: fields.ownerId,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw initiativesNotFound(initiativesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "initiatives",
        initiativesId,
        correlationId,
      );
      const mapped = toInitiatives(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createInitiativesEvent(
            fields.status as keyof typeof initiativesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createInitiativesEvent(
          "updated",
          { initiativesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toInitiatives(updated);
  }

}

export async function getInitiativesService(): Promise<InitiativesService> {
  return new InitiativesService(await getDatabaseClient());
}
