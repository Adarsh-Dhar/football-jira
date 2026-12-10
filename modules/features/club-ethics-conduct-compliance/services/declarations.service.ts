import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DeclarationsRepository,
  toDeclarations,
} from "../repositories/declarations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  declarationsNotFound,
  declarationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDeclarationsEvent, declarationsEventNames } from "../events/index.ts";
import {
  DECLARATIONS_STATUSES,
  DECLARATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DeclarationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDeclarationsInput {
  declarantId: string;
  declarationType: string;
  description?: string;
}

export interface UpdateDeclarationsInput {
  declarantId?: string;
  declarationType?: string;
  description?: string;
  status?: string;
}


export class DeclarationsService {
  private readonly repo: DeclarationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DeclarationsRepository(db);
  }

  async list(clubId: string, query: DeclarationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DECLARATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown declarations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDeclarations), total, page, limit);
  }

  async get(clubId: string, declarationsId: string) {
    const row = await this.repo.findById(clubId, declarationsId);
    if (!row) {
      throw declarationsNotFound(declarationsId);
    }
    return toDeclarations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDeclarationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DeclarationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        declarantId: input.declarantId,
        declarationType: input.declarationType,
        description: input.description,
      });

      await outbox.append(
        createDeclarationsEvent(
          "created",
          toDeclarations(row),
          domainEventMeta(clubId, actorId, "declarations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDeclarations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    declarationsId: string,
    fields: UpdateDeclarationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, declarationsId);
    if (!existing) {
      throw declarationsNotFound(declarationsId);
    }

    if (fields.status !== undefined) {
      if (!DECLARATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown declarations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DECLARATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw declarationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DeclarationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, declarationsId, {
        declarantId: fields.declarantId,
        declarationType: fields.declarationType,
        description: fields.description,
        status: fields.status,
      });
      if (!row) {
        throw declarationsNotFound(declarationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "declarations",
        declarationsId,
        correlationId,
      );
      const mapped = toDeclarations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDeclarationsEvent(
            fields.status as keyof typeof declarationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDeclarationsEvent(
          "updated",
          { declarationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDeclarations(updated);
  }

}

export async function getDeclarationsService(): Promise<DeclarationsService> {
  return new DeclarationsService(await getDatabaseClient());
}
