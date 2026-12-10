import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReportsRepository,
  toReports,
} from "../repositories/reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  reportsNotFound,
  reportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createReportsEvent, reportsEventNames } from "../events/index.ts";
import {
  REPORTS_STATUSES,
  REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateReportsInput {
  title: string;
  periodStart?: string;
  periodEnd?: string;
}

export interface UpdateReportsInput {
  title?: string;
  periodStart?: string;
  periodEnd?: string;
  status?: string;
}


export class ReportsService {
  private readonly repo: ReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ReportsRepository(db);
  }

  async list(clubId: string, query: ReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toReports), total, page, limit);
  }

  async get(clubId: string, reportsId: string) {
    const row = await this.repo.findById(clubId, reportsId);
    if (!row) {
      throw reportsNotFound(reportsId);
    }
    return toReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
      });

      await outbox.append(
        createReportsEvent(
          "created",
          toReports(row),
          domainEventMeta(clubId, actorId, "reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    reportsId: string,
    fields: UpdateReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, reportsId);
    if (!existing) {
      throw reportsNotFound(reportsId);
    }

    if (fields.status !== undefined) {
      if (!REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw reportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, reportsId, {
        title: fields.title,
        periodStart: fields.periodStart,
        periodEnd: fields.periodEnd,
        status: fields.status,
      });
      if (!row) {
        throw reportsNotFound(reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "reports",
        reportsId,
        correlationId,
      );
      const mapped = toReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createReportsEvent(
            fields.status as keyof typeof reportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createReportsEvent(
          "updated",
          { reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toReports(updated);
  }

}

export async function getReportsService(): Promise<ReportsService> {
  return new ReportsService(await getDatabaseClient());
}
