import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  IntegrityReportsRepository,
  toIntegrityReports,
} from "../repositories/integrity-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  integrityReportsNotFound,
  integrityReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createIntegrityReportsEvent, integrityReportsEventNames } from "../events/index.ts";
import {
  INTEGRITY_REPORTS_STATUSES,
  INTEGRITY_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface IntegrityReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateIntegrityReportsInput {
  title: string;
  integrityType: string;
  summary?: string;
  reportedOn?: string;
}

export interface UpdateIntegrityReportsInput {
  title?: string;
  integrityType?: string;
  summary?: string;
  reportedOn?: string;
  status?: string;
}


export class IntegrityReportsService {
  private readonly repo: IntegrityReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new IntegrityReportsRepository(db);
  }

  async list(clubId: string, query: IntegrityReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INTEGRITY_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown integrity-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toIntegrityReports), total, page, limit);
  }

  async get(clubId: string, integrity_reportsId: string) {
    const row = await this.repo.findById(clubId, integrity_reportsId);
    if (!row) {
      throw integrityReportsNotFound(integrity_reportsId);
    }
    return toIntegrityReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateIntegrityReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new IntegrityReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        integrityType: input.integrityType,
        summary: input.summary,
        reportedOn: input.reportedOn,
      });

      await outbox.append(
        createIntegrityReportsEvent(
          "created",
          toIntegrityReports(row),
          domainEventMeta(clubId, actorId, "integrity_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toIntegrityReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    integrity_reportsId: string,
    fields: UpdateIntegrityReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, integrity_reportsId);
    if (!existing) {
      throw integrityReportsNotFound(integrity_reportsId);
    }

    if (fields.status !== undefined) {
      if (!INTEGRITY_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown integrity-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          INTEGRITY_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw integrityReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new IntegrityReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, integrity_reportsId, {
        title: fields.title,
        integrityType: fields.integrityType,
        summary: fields.summary,
        reportedOn: fields.reportedOn,
        status: fields.status,
      });
      if (!row) {
        throw integrityReportsNotFound(integrity_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "integrity_reports",
        integrity_reportsId,
        correlationId,
      );
      const mapped = toIntegrityReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createIntegrityReportsEvent(
            fields.status as keyof typeof integrityReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createIntegrityReportsEvent(
          "updated",
          { integrity_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toIntegrityReports(updated);
  }

}

export async function getIntegrityReportsService(): Promise<IntegrityReportsService> {
  return new IntegrityReportsService(await getDatabaseClient());
}
