import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReportRepository,
  toReport,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invalidInput,
  reportInvalidPeriod,
  reportInvalidTransition,
  reportNotFound
} from "../errors/index.ts";
import { createReportEvent } from "../events/index.ts";
import {
  REPORT_STATUSES,
  REPORT_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

function assertReportPeriod(
  periodStart?: string | null,
  periodEnd?: string | null,
) {
  if (periodStart && periodEnd && periodEnd < periodStart) {
    throw reportInvalidPeriod({ periodStart, periodEnd });
  }
}

export interface ReportListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateReportInput {
  title: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  parameters?: Record<string, unknown> | null;
}

export interface UpdateReportInput {
  title?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  parameters?: Record<string, unknown> | null;
  status?: string | null;
}

export class ReportService {
  private readonly reports: ReportRepository;
  constructor(private readonly db: SqlClient) {
    this.reports = new ReportRepository(db);
  }

  async list(clubId: string, query: ReportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REPORT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown report status: ${query.status}`);
    }
    const { rows, total } = await this.reports.list(clubId, {
      status: query.status, page, limit,
    });

    return paginatedResult(rows.map(toReport), total, page, limit);
  }

  async get(clubId: string, reportId: string) {
    const row = await this.reports.findById(clubId, reportId);
    if (!row) {
      throw reportNotFound(reportId);
    }
    return toReport(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReportInput,
    correlationId?: string,
  ) {
    assertReportPeriod(input.periodStart, input.periodEnd);
    const report = await this.reports.create({
      clubId,
      title: input.title,
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      parameters: input.parameters
    });

    await new EventOutboxWriter(this.db).append(
      createReportEvent(
        "created",
        toReport(report),
        domainEventMeta(clubId, actorId, "report", report.id, correlationId),
      ),
    );
    return toReport(report);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    reportId: string,
    fields: UpdateReportInput,
  ) {
    const existing = await this.reports.findById(clubId, reportId);
    if (!existing) {
      throw reportNotFound(reportId);
    }

    const currentTransitions = REPORT_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw reportInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!REPORT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown report status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = REPORT_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw reportInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const nextStart = fields.periodStart ?? (existing.period_start ? String(existing.period_start).slice(0, 10) : undefined);
    const nextEnd = fields.periodEnd ?? (existing.period_end ? String(existing.period_end).slice(0, 10) : undefined);
    assertReportPeriod(nextStart, nextEnd);
    const updated = await this.reports.update(clubId, reportId, {
      title: fields.title,
      periodStart: fields.periodStart,
      periodEnd: fields.periodEnd,
      parameters: fields.parameters,
      status: fields.status
    });
    if (!updated) {
      throw reportNotFound(reportId);
    }

    const meta = domainEventMeta(clubId, actorId, "report", reportId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "generated" && existing.status !== "generated") {
      await outbox.append(
        createReportEvent("generated", toReport(updated), meta),
      );
      return toReport(updated);
    }
    await outbox.append(
      createReportEvent(
        "updated",
        { reportId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toReport(updated);
  }

}

export async function getReportService(): Promise<ReportService> {
  return new ReportService(await getDatabaseClient());
}
