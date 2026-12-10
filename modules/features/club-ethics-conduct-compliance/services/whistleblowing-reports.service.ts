import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  WhistleblowingReportsRepository,
  toWhistleblowingReports,
} from "../repositories/whistleblowing-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  whistleblowingReportsNotFound,
  whistleblowingReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createWhistleblowingReportsEvent, whistleblowingReportsEventNames } from "../events/index.ts";
import {
  WHISTLEBLOWING_REPORTS_STATUSES,
  WHISTLEBLOWING_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface WhistleblowingReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateWhistleblowingReportsInput {
  category: string;
  summary?: string;
  receivedAt?: string;
}

export interface UpdateWhistleblowingReportsInput {
  category?: string;
  summary?: string;
  receivedAt?: string;
  status?: string;
}


export class WhistleblowingReportsService {
  private readonly repo: WhistleblowingReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new WhistleblowingReportsRepository(db);
  }

  async list(clubId: string, query: WhistleblowingReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !WHISTLEBLOWING_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown whistleblowing-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toWhistleblowingReports), total, page, limit);
  }

  async get(clubId: string, whistleblowing_reportsId: string) {
    const row = await this.repo.findById(clubId, whistleblowing_reportsId);
    if (!row) {
      throw whistleblowingReportsNotFound(whistleblowing_reportsId);
    }
    return toWhistleblowingReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWhistleblowingReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new WhistleblowingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        category: input.category,
        summary: input.summary,
        receivedAt: input.receivedAt,
      });

      await outbox.append(
        createWhistleblowingReportsEvent(
          "created",
          toWhistleblowingReports(row),
          domainEventMeta(clubId, actorId, "whistleblowing_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toWhistleblowingReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    whistleblowing_reportsId: string,
    fields: UpdateWhistleblowingReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, whistleblowing_reportsId);
    if (!existing) {
      throw whistleblowingReportsNotFound(whistleblowing_reportsId);
    }

    if (fields.status !== undefined) {
      if (!WHISTLEBLOWING_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown whistleblowing-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          WHISTLEBLOWING_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw whistleblowingReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new WhistleblowingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, whistleblowing_reportsId, {
        category: fields.category,
        summary: fields.summary,
        receivedAt: fields.receivedAt,
        status: fields.status,
      });
      if (!row) {
        throw whistleblowingReportsNotFound(whistleblowing_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "whistleblowing_reports",
        whistleblowing_reportsId,
        correlationId,
      );
      const mapped = toWhistleblowingReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createWhistleblowingReportsEvent(
            fields.status as keyof typeof whistleblowingReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createWhistleblowingReportsEvent(
          "updated",
          { whistleblowing_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toWhistleblowingReports(updated);
  }

}

export async function getWhistleblowingReportsService(): Promise<WhistleblowingReportsService> {
  return new WhistleblowingReportsService(await getDatabaseClient());
}
