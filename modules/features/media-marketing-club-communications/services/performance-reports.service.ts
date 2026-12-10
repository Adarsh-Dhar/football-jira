import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  PerformanceReportsRepository,
  toPerformanceReports,
} from "../repositories/performance-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  performanceReportsNotFound,
  performanceReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createPerformanceReportsEvent, performanceReportsEventNames } from "../events/index.ts";
import {
  PERFORMANCE_REPORTS_STATUSES,
  PERFORMANCE_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface PerformanceReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreatePerformanceReportsInput {
  title: string;
  period?: string;
  storageKey?: string;
}

export interface UpdatePerformanceReportsInput {
  title?: string;
  period?: string;
  storageKey?: string;
  status?: string;
}


export class PerformanceReportsService {
  private readonly repo: PerformanceReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new PerformanceReportsRepository(db);
  }

  async list(clubId: string, query: PerformanceReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !PERFORMANCE_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown performance-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toPerformanceReports), total, page, limit);
  }

  async get(clubId: string, performance_reportsId: string) {
    const row = await this.repo.findById(clubId, performance_reportsId);
    if (!row) {
      throw performanceReportsNotFound(performance_reportsId);
    }
    return toPerformanceReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePerformanceReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new PerformanceReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        period: input.period,
        storageKey: input.storageKey,
      });

      await outbox.append(
        createPerformanceReportsEvent(
          "created",
          toPerformanceReports(row),
          domainEventMeta(clubId, actorId, "performance_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toPerformanceReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    performance_reportsId: string,
    fields: UpdatePerformanceReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, performance_reportsId);
    if (!existing) {
      throw performanceReportsNotFound(performance_reportsId);
    }

    if (fields.status !== undefined) {
      if (!PERFORMANCE_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown performance-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          PERFORMANCE_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw performanceReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PerformanceReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, performance_reportsId, {
        title: fields.title,
        period: fields.period,
        storageKey: fields.storageKey,
        status: fields.status,
      });
      if (!row) {
        throw performanceReportsNotFound(performance_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "performance_reports",
        performance_reportsId,
        correlationId,
      );
      const mapped = toPerformanceReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createPerformanceReportsEvent(
            fields.status as keyof typeof performanceReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createPerformanceReportsEvent(
          "updated",
          { performance_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toPerformanceReports(updated);
  }

}

export async function getPerformanceReportsService(): Promise<PerformanceReportsService> {
  return new PerformanceReportsService(await getDatabaseClient());
}
