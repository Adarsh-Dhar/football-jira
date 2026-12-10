import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  VisitorsRepository,
  toVisitors,
} from "../repositories/visitors.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  visitorsNotFound,
  visitorsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createVisitorsEvent, visitorsEventNames } from "../events/index.ts";
import {
  VISITORS_STATUSES,
  VISITORS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface VisitorsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateVisitorsInput {
  title: string;
  hostId?: string;
  visitAt?: string;
}

export interface UpdateVisitorsInput {
  title?: string;
  hostId?: string;
  visitAt?: string;
  status?: string;
}


export class VisitorsService {
  private readonly repo: VisitorsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new VisitorsRepository(db);
  }

  async list(clubId: string, query: VisitorsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !VISITORS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown visitors status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toVisitors), total, page, limit);
  }

  async get(clubId: string, visitorsId: string) {
    const row = await this.repo.findById(clubId, visitorsId);
    if (!row) {
      throw visitorsNotFound(visitorsId);
    }
    return toVisitors(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateVisitorsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new VisitorsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        hostId: input.hostId,
        visitAt: input.visitAt,
      });

      await outbox.append(
        createVisitorsEvent(
          "created",
          toVisitors(row),
          domainEventMeta(clubId, actorId, "visitors", row.id, correlationId),
        ),
      );
      return row;
    });

    return toVisitors(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    visitorsId: string,
    fields: UpdateVisitorsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, visitorsId);
    if (!existing) {
      throw visitorsNotFound(visitorsId);
    }

    if (fields.status !== undefined) {
      if (!VISITORS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown visitors status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          VISITORS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw visitorsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new VisitorsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, visitorsId, {
        title: fields.title,
        hostId: fields.hostId,
        visitAt: fields.visitAt,
        status: fields.status,
      });
      if (!row) {
        throw visitorsNotFound(visitorsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "visitors",
        visitorsId,
        correlationId,
      );
      const mapped = toVisitors(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createVisitorsEvent(
            fields.status as keyof typeof visitorsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createVisitorsEvent(
          "updated",
          { visitorsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toVisitors(updated);
  }

}

export async function getVisitorsService(): Promise<VisitorsService> {
  return new VisitorsService(await getDatabaseClient());
}
