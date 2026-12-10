import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ProceduresRepository,
  toProcedures,
} from "../repositories/procedures.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  proceduresNotFound,
  proceduresInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createProceduresEvent, proceduresEventNames } from "../events/index.ts";
import {
  PROCEDURES_STATUSES,
  PROCEDURES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ProceduresListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateProceduresInput {
  title: string;
  category: string;
  ownerId?: string;
  contentRef?: string;
}

export interface UpdateProceduresInput {
  title?: string;
  category?: string;
  ownerId?: string;
  contentRef?: string;
  status?: string;
}


export class ProceduresService {
  private readonly repo: ProceduresRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ProceduresRepository(db);
  }

  async list(clubId: string, query: ProceduresListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PROCEDURES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown procedures status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toProcedures), total, page, limit);
  }

  async get(clubId: string, proceduresId: string) {
    const row = await this.repo.findById(clubId, proceduresId);
    if (!row) {
      throw proceduresNotFound(proceduresId);
    }
    return toProcedures(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateProceduresInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ProceduresRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        category: input.category,
        ownerId: input.ownerId,
        contentRef: input.contentRef,
      });

      await outbox.append(
        createProceduresEvent(
          "created",
          toProcedures(row),
          domainEventMeta(clubId, actorId, "procedures", row.id, correlationId),
        ),
      );
      return row;
    });

    return toProcedures(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    proceduresId: string,
    fields: UpdateProceduresInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, proceduresId);
    if (!existing) {
      throw proceduresNotFound(proceduresId);
    }

    if (fields.status !== undefined) {
      if (!PROCEDURES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown procedures status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PROCEDURES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw proceduresInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ProceduresRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, proceduresId, {
        title: fields.title,
        category: fields.category,
        ownerId: fields.ownerId,
        contentRef: fields.contentRef,
        status: fields.status,
      });
      if (!row) {
        throw proceduresNotFound(proceduresId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "procedures",
        proceduresId,
        correlationId,
      );
      const mapped = toProcedures(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createProceduresEvent(
            fields.status as keyof typeof proceduresEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createProceduresEvent(
          "updated",
          { proceduresId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toProcedures(updated);
  }
  /** approve -> active */
  async approve(
    clubId: string,
    actorId: string | undefined,
    proceduresId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      proceduresId,
      "active",
      correlationId,
    );
  }
  /** reject -> active */
  async reject(
    clubId: string,
    actorId: string | undefined,
    proceduresId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      proceduresId,
      "active",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    proceduresId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, proceduresId);
    if (!existing) {
      throw proceduresNotFound(proceduresId);
    }
    if (
      !isValidTransition(
        PROCEDURES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw proceduresInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ProceduresRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, proceduresId, {
        status: targetStatus,
      });
      if (!row) {
        throw proceduresNotFound(proceduresId);
      }

      await outbox.append(
        createProceduresEvent(
          targetStatus as keyof typeof proceduresEventNames,
          toProcedures(row),
          domainEventMeta(
            clubId,
            actorId,
            "procedures",
            proceduresId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toProcedures(updated);
  }

}

export async function getProceduresService(): Promise<ProceduresService> {
  return new ProceduresService(await getDatabaseClient());
}
