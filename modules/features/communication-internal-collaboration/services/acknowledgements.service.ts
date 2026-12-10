import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AcknowledgementsRepository,
  toAcknowledgements,
} from "../repositories/acknowledgements.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  acknowledgementsNotFound,
  acknowledgementsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAcknowledgementsEvent, acknowledgementsEventNames } from "../events/index.ts";
import {
  ACKNOWLEDGEMENTS_STATUSES,
  ACKNOWLEDGEMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AcknowledgementsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAcknowledgementsInput {
  title: string;
  subjectId?: string;
  userId?: string;
  acknowledgedAt?: string;
}

export interface UpdateAcknowledgementsInput {
  title?: string;
  subjectId?: string;
  userId?: string;
  acknowledgedAt?: string;
  status?: string;
}


export class AcknowledgementsService {
  private readonly repo: AcknowledgementsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AcknowledgementsRepository(db);
  }

  async list(clubId: string, query: AcknowledgementsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ACKNOWLEDGEMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown acknowledgements status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAcknowledgements), total, page, limit);
  }

  async get(clubId: string, acknowledgementsId: string) {
    const row = await this.repo.findById(clubId, acknowledgementsId);
    if (!row) {
      throw acknowledgementsNotFound(acknowledgementsId);
    }
    return toAcknowledgements(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAcknowledgementsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AcknowledgementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        subjectId: input.subjectId,
        userId: input.userId,
        acknowledgedAt: input.acknowledgedAt,
      });

      await outbox.append(
        createAcknowledgementsEvent(
          "created",
          toAcknowledgements(row),
          domainEventMeta(clubId, actorId, "acknowledgements", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAcknowledgements(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    acknowledgementsId: string,
    fields: UpdateAcknowledgementsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, acknowledgementsId);
    if (!existing) {
      throw acknowledgementsNotFound(acknowledgementsId);
    }

    if (fields.status !== undefined) {
      if (!ACKNOWLEDGEMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown acknowledgements status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ACKNOWLEDGEMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw acknowledgementsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AcknowledgementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, acknowledgementsId, {
        title: fields.title,
        subjectId: fields.subjectId,
        userId: fields.userId,
        acknowledgedAt: fields.acknowledgedAt,
        status: fields.status,
      });
      if (!row) {
        throw acknowledgementsNotFound(acknowledgementsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "acknowledgements",
        acknowledgementsId,
        correlationId,
      );
      const mapped = toAcknowledgements(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAcknowledgementsEvent(
            fields.status as keyof typeof acknowledgementsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAcknowledgementsEvent(
          "updated",
          { acknowledgementsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAcknowledgements(updated);
  }
  /** acknowledge -> acknowledged */
  async acknowledge(
    clubId: string,
    actorId: string | undefined,
    acknowledgementsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      acknowledgementsId,
      "acknowledged",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    acknowledgementsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, acknowledgementsId);
    if (!existing) {
      throw acknowledgementsNotFound(acknowledgementsId);
    }
    if (
      !isValidTransition(
        ACKNOWLEDGEMENTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw acknowledgementsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AcknowledgementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, acknowledgementsId, {
        status: targetStatus,
      });
      if (!row) {
        throw acknowledgementsNotFound(acknowledgementsId);
      }

      await outbox.append(
        createAcknowledgementsEvent(
          targetStatus as keyof typeof acknowledgementsEventNames,
          toAcknowledgements(row),
          domainEventMeta(
            clubId,
            actorId,
            "acknowledgements",
            acknowledgementsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAcknowledgements(updated);
  }

}

export async function getAcknowledgementsService(): Promise<AcknowledgementsService> {
  return new AcknowledgementsService(await getDatabaseClient());
}
