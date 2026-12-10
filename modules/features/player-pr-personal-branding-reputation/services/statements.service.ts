import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  StatementsRepository,
  toStatements,
} from "../repositories/statements.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  statementsNotFound,
  statementsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createStatementsEvent, statementsEventNames } from "../events/index.ts";
import {
  STATEMENTS_STATUSES,
  STATEMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface StatementsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateStatementsInput {
  incidentId?: string;
  title: string;
  bodyRef?: string;
}

export interface UpdateStatementsInput {
  incidentId?: string;
  title?: string;
  bodyRef?: string;
  status?: string;
}


export class StatementsService {
  private readonly repo: StatementsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new StatementsRepository(db);
  }

  async list(clubId: string, query: StatementsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !STATEMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown statements status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toStatements), total, page, limit);
  }

  async get(clubId: string, statementsId: string) {
    const row = await this.repo.findById(clubId, statementsId);
    if (!row) {
      throw statementsNotFound(statementsId);
    }
    return toStatements(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateStatementsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new StatementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        incidentId: input.incidentId,
        title: input.title,
        bodyRef: input.bodyRef,
      });

      await outbox.append(
        createStatementsEvent(
          "created",
          toStatements(row),
          domainEventMeta(clubId, actorId, "statements", row.id, correlationId),
        ),
      );
      return row;
    });

    return toStatements(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    statementsId: string,
    fields: UpdateStatementsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, statementsId);
    if (!existing) {
      throw statementsNotFound(statementsId);
    }

    if (fields.status !== undefined) {
      if (!STATEMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown statements status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          STATEMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw statementsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new StatementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, statementsId, {
        incidentId: fields.incidentId,
        title: fields.title,
        bodyRef: fields.bodyRef,
        status: fields.status,
      });
      if (!row) {
        throw statementsNotFound(statementsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "statements",
        statementsId,
        correlationId,
      );
      const mapped = toStatements(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createStatementsEvent(
            fields.status as keyof typeof statementsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createStatementsEvent(
          "updated",
          { statementsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toStatements(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    statementsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      statementsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> approved */
  async reject(
    clubId: string,
    actorId: string | undefined,
    statementsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      statementsId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    statementsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, statementsId);
    if (!existing) {
      throw statementsNotFound(statementsId);
    }
    if (
      !isValidTransition(
        STATEMENTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw statementsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new StatementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, statementsId, {
        status: targetStatus,
      });
      if (!row) {
        throw statementsNotFound(statementsId);
      }

      await outbox.append(
        createStatementsEvent(
          targetStatus as keyof typeof statementsEventNames,
          toStatements(row),
          domainEventMeta(
            clubId,
            actorId,
            "statements",
            statementsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toStatements(updated);
  }

}

export async function getStatementsService(): Promise<StatementsService> {
  return new StatementsService(await getDatabaseClient());
}
