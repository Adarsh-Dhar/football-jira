import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CelebrationsRepository,
  toCelebrations,
} from "../repositories/celebrations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  celebrationsNotFound,
  celebrationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCelebrationsEvent, celebrationsEventNames } from "../events/index.ts";
import {
  CELEBRATIONS_STATUSES,
  CELEBRATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CelebrationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCelebrationsInput {
  title: string;
  celebrationType: string;
  occursOn?: string;
}

export interface UpdateCelebrationsInput {
  title?: string;
  celebrationType?: string;
  occursOn?: string;
  status?: string;
}


export class CelebrationsService {
  private readonly repo: CelebrationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CelebrationsRepository(db);
  }

  async list(clubId: string, query: CelebrationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CELEBRATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown celebrations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCelebrations), total, page, limit);
  }

  async get(clubId: string, celebrationsId: string) {
    const row = await this.repo.findById(clubId, celebrationsId);
    if (!row) {
      throw celebrationsNotFound(celebrationsId);
    }
    return toCelebrations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCelebrationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CelebrationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        celebrationType: input.celebrationType,
        occursOn: input.occursOn,
      });

      await outbox.append(
        createCelebrationsEvent(
          "created",
          toCelebrations(row),
          domainEventMeta(clubId, actorId, "celebrations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCelebrations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    celebrationsId: string,
    fields: UpdateCelebrationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, celebrationsId);
    if (!existing) {
      throw celebrationsNotFound(celebrationsId);
    }

    if (fields.status !== undefined) {
      if (!CELEBRATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown celebrations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CELEBRATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw celebrationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CelebrationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, celebrationsId, {
        title: fields.title,
        celebrationType: fields.celebrationType,
        occursOn: fields.occursOn,
        status: fields.status,
      });
      if (!row) {
        throw celebrationsNotFound(celebrationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "celebrations",
        celebrationsId,
        correlationId,
      );
      const mapped = toCelebrations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCelebrationsEvent(
            fields.status as keyof typeof celebrationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCelebrationsEvent(
          "updated",
          { celebrationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCelebrations(updated);
  }

}

export async function getCelebrationsService(): Promise<CelebrationsService> {
  return new CelebrationsService(await getDatabaseClient());
}
