import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FinancialReportsRepository,
  toFinancialReports,
} from "../repositories/financial-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  financialReportsNotFound,
  financialReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import {
  createFinancialReportsEvent, financialReportsEventNames } from "../events/index.ts";
import { FinancialReportGenerator } from "./financial-report-generator.service.ts";
import {
  FINANCIAL_REPORTS_STATUSES,
  FINANCIAL_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface FinancialReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFinancialReportsInput {
  title: string;
  periodStart?: string;
  periodEnd?: string;
  parameters?: string;
}

export interface UpdateFinancialReportsInput {
  title?: string;
  periodStart?: string;
  periodEnd?: string;
  parameters?: string;
  status?: string;
}


export class FinancialReportsService {
  private readonly repo: FinancialReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FinancialReportsRepository(db);
  }

  async list(clubId: string, query: FinancialReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !FINANCIAL_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown financial-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toFinancialReports), total, page, limit);
  }

  async get(clubId: string, financial_reportsId: string) {
    const row = await this.repo.findById(clubId, financial_reportsId);
    if (!row) {
      throw financialReportsNotFound(financial_reportsId);
    }
    return toFinancialReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFinancialReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FinancialReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        parameters: input.parameters,
      });

      await outbox.append(
        createFinancialReportsEvent(
          "created",
          toFinancialReports(row),
          domainEventMeta(clubId, actorId, "financial_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFinancialReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    financial_reportsId: string,
    fields: UpdateFinancialReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, financial_reportsId);
    if (!existing) {
      throw financialReportsNotFound(financial_reportsId);
    }

    if (fields.status !== undefined) {
      if (!FINANCIAL_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown financial-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          FINANCIAL_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw financialReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FinancialReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, financial_reportsId, {
        title: fields.title,
        periodStart: fields.periodStart,
        periodEnd: fields.periodEnd,
        parameters: fields.parameters,
        status: fields.status,
      });
      if (!row) {
        throw financialReportsNotFound(financial_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "financial_reports",
        financial_reportsId,
        correlationId,
      );
      const mapped = toFinancialReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createFinancialReportsEvent(
            fields.status as keyof typeof financialReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createFinancialReportsEvent(
          "updated",
          { financial_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFinancialReports(updated);
  }

  /**
   * Generate the real financial report: aggregate the live finance
   * tables for the report's period, persist the computed payload in
   * report_data and only then mark the report as generated.
   */
  async generate(
    clubId: string,
    actorId: string | undefined,
    financial_reportsId: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, financial_reportsId);
    if (!existing) {
      throw financialReportsNotFound(financial_reportsId);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FinancialReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const generator = new FinancialReportGenerator(tx);

      const reportData = await generator.generate(clubId, {
        periodStart: existing.period_start
          ? String(existing.period_start).slice(0, 10)
          : null,
        periodEnd: existing.period_end
          ? String(existing.period_end).slice(0, 10)
          : null,
      });

      const row = await repo.update(clubId, financial_reportsId, {
        reportData,
        generatedAt: new Date().toISOString(),
        status: "generated",
      });
      if (!row) {
        throw financialReportsNotFound(financial_reportsId);
      }

      await outbox.append(
        createFinancialReportsEvent(
          "generated",
          toFinancialReports(row),
          domainEventMeta(
            clubId,
            actorId,
            "financial_reports",
            financial_reportsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toFinancialReports(updated);
  }

}

export async function getFinancialReportsService(): Promise<FinancialReportsService> {
  return new FinancialReportsService(await getDatabaseClient());
}
