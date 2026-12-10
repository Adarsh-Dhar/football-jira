import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/index.ts";
import {
  invalidInput,
  invalidReportTransition,
  reportGenerationFailed,
  reportNotFound,
  unsupportedReportType,
} from "../errors/index.ts";
import { createReportEvent } from "../events/index.ts";
import {
  ReportRepository,
  toReport,
} from "../repositories/reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type { PageQuery, PageResult } from "../types/index.ts";
import { pageMeta } from "../types/index.ts";

export const REPORT_STATUSES = [
  "requested",
  "generated",
  "failed",
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Report types the generator can produce data for. */
export const GENERATABLE_REPORT_TYPES = [
  "overview",
  "briefings",
  "calendar-events",
  "notifications",
  "kpis",
  "widgets",
] as const;

export type GeneratableReportType =
  (typeof GENERATABLE_REPORT_TYPES)[number];

function isGeneratable(
  reportType: string,
): reportType is GeneratableReportType {
  return GENERATABLE_REPORT_TYPES.includes(
    reportType as GeneratableReportType,
  );
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  reportId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "report",
    aggregateId: reportId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export interface ReportListQuery extends PageQuery {
  status?: string;
  reportType?: string;
}

export interface CreateReportInput {
  title: string;
  reportType: string;
  periodStart?: string;
  periodEnd?: string;
  parameters?: Record<string, unknown>;
}

export interface UpdateReportInput extends Partial<CreateReportInput> {
  status?: string;
}

interface ReportResultPayload {
  type: string;
  generatedAt: string;
  filters: Record<string, unknown>;
  data: Record<string, unknown>[];
}

export class ReportService {
  private readonly reports: ReportRepository;

  constructor(private readonly db: SqlClient) {
    this.reports = new ReportRepository(db);
  }

  private async query(
    text: string,
    params: unknown[] = [],
  ): Promise<Record<string, unknown>[]> {
    const result = await this.db.query(text, params);
    return result.rows as Record<string, unknown>[];
  }

  private async count(
    table: string,
    clubId: string,
  ): Promise<number> {
    const rows = await this.query(
      `SELECT COUNT(*)::int AS count FROM ${table}
       WHERE club_id = $1`,
      [clubId],
    );
    return Number(rows[0]?.count ?? 0);
  }

  /**
   * Optional period clause shared by time-bounded sections.
   * Appends $n placeholders to params.
   */
  private periodClause(
    params: unknown[],
    column: string,
    start?: string,
    end?: string,
  ): string {
    const clauses: string[] = [];
    if (start) {
      params.push(start);
      clauses.push(`${column} >= $${params.length}::date`);
    }
    if (end) {
      params.push(end);
      clauses.push(
        `${column} < ($${params.length}::date + interval '1 day')`,
      );
    }
    return clauses.length ? `AND ${clauses.join(" AND ")}` : "";
  }

  async list(
    clubId: string,
    query: ReportListQuery,
  ): Promise<PageResult<ReturnType<typeof toReport>>> {
    if (query.status) {
      if (
        !REPORT_STATUSES.includes(query.status as ReportStatus)
      ) {
        throw invalidReportTransition("unknown", query.status);
      }
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const { rows, total } = await this.reports.list(clubId, {
      status: query.status,
      reportType: query.reportType,
      page,
      pageSize,
    });

    return {
      data: rows.map(toReport),
      meta: pageMeta(total, page, pageSize),
    };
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
    if (input.periodStart && input.periodEnd) {
      if (input.periodEnd < input.periodStart) {
        throw invalidInput(
          "periodEnd must not be before periodStart",
          { periodStart: input.periodStart, periodEnd: input.periodEnd },
        );
      }
    }

    const report = await withTransaction(this.db, async (tx) => {
      const repo = new ReportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        reportType: input.reportType,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        parameters: input.parameters,
      });

      await outbox.append(
        createReportEvent(
          "requested",
          { reportId: row.id, reportType: row.report_type },
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toReport(report);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    reportId: string,
    input: UpdateReportInput,
    correlationId?: string,
  ) {
    const existing = await this.reports.findById(clubId, reportId);
    if (!existing) {
      throw reportNotFound(reportId);
    }

    const from = existing.status as ReportStatus;

    // Only a failed report may be resubmitted for generation;
    // generated reports are immutable.
    if (input.status !== undefined) {
      if (
        !(from === "failed" && input.status === "requested")
      ) {
        throw invalidReportTransition(from, input.status);
      }
    } else if (from !== "requested" && from !== "failed") {
      throw invalidReportTransition(from);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, reportId, {
        title: input.title,
        reportType: input.reportType,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        parameters: input.parameters,
        status: input.status,
        // Reset generation artefacts when retrying.
        ...(input.status === "requested"
          ? { result: null, generatedAt: null, error: null }
          : {}),
      });
      if (!row) {
        throw reportNotFound(reportId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        reportId,
        correlationId,
      );
      // A retried report emits cmd.report.requested again so
      // the consumer regenerates it; other edits emit updated.
      await outbox.append(
        createReportEvent(
          input.status === "requested" ? "requested" : "updated",
          input.status === "requested"
            ? { reportId, reportType: row.report_type }
            : { reportId, changes: Object.keys(input) },
          meta,
        ),
      );
      return row;
    });

    return toReport(updated);
  }

  /**
   * Generates the payload for a requested report and marks it
   * generated (or failed). Called by the cmd.report.requested
   * event consumer and the reports.requested-report-processing
   * job. Idempotent: reports not in 'requested' status are
   * returned unchanged.
   */
  async processRequested(
    clubId: string,
    reportId: string,
  ) {
    const row = await this.reports.findById(clubId, reportId);
    if (!row) {
      throw reportNotFound(reportId);
    }
    if (row.status !== "requested") {
      return toReport(row);
    }

    const filters = {
      periodStart: row.period_start
        ? String(row.period_start).slice(0, 10)
        : undefined,
      periodEnd: row.period_end
        ? String(row.period_end).slice(0, 10)
        : undefined,
      ...(typeof row.parameters === "object" && row.parameters
        ? row.parameters
        : {}),
    } as Record<string, unknown>;

    try {
      const data = await this.generateData(
        clubId,
        row.report_type,
        filters,
      );
      const payload: ReportResultPayload = {
        type: row.report_type,
        generatedAt: new Date().toISOString(),
        filters,
        data,
      };

      const updated = await withTransaction(this.db, async (tx) => {
        const repo = new ReportRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const next = await repo.update(clubId, reportId, {
          status: "generated",
          result: payload as unknown as Record<string, unknown>,
          generatedAt: payload.generatedAt,
          error: null,
        });
        if (!next) {
          throw reportNotFound(reportId);
        }
        await outbox.append(
          createReportEvent(
            "generated",
            { reportId, reportType: row.report_type, rowCount: data.length },
            domainEventMeta(clubId, undefined, reportId),
          ),
        );
        return next;
      });

      return toReport(updated);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      const updated = await withTransaction(this.db, async (tx) => {
        const repo = new ReportRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const next = await repo.update(clubId, reportId, {
          status: "failed",
          error: message.slice(0, 2000),
        });
        await outbox.append(
          createReportEvent(
            "failed",
            { reportId, reportType: row.report_type, error: message },
            domainEventMeta(clubId, undefined, reportId),
          ),
        );
        return next;
      });

      if (updated) {
        return toReport(updated);
      }
      throw reportGenerationFailed(reportId, error);
    }
  }

  /** Processes a bounded batch of requested reports (job use). */
  async processRequestedBatch(limit = 25): Promise<{
    processed: number;
    failed: number;
  }> {
    const rows = await this.reports.listRequested(limit);
    let processed = 0;
    let failed = 0;
    for (const row of rows) {
      try {
        const result = await this.processRequested(
          row.club_id,
          row.id,
        );
        if (result.status === "generated") {
          processed += 1;
        } else {
          failed += 1;
        }
      } catch {
        failed += 1;
      }
    }
    return { processed, failed };
  }

  private async generateData(
    clubId: string,
    reportType: string,
    filters: Record<string, unknown>,
  ): Promise<Record<string, unknown>[]> {
    if (!isGeneratable(reportType)) {
      throw unsupportedReportType(reportType);
    }

    const start = filters.periodStart as string | undefined;
    const end = filters.periodEnd as string | undefined;

    switch (reportType) {
      case "overview": {
        const [
          briefings,
          calendarEvents,
          notifications,
          kpis,
          widgets,
          reports,
        ] = await Promise.all([
          this.count("cmd_briefings", clubId),
          this.count("cmd_calendar_events", clubId),
          this.count("cmd_notifications", clubId),
          this.count("cmd_kpis", clubId),
          this.count("cmd_widgets", clubId),
          this.count("cmd_reports", clubId),
        ]);
        return [
          {
            briefings,
            calendarEvents,
            notifications,
            kpis,
            widgets,
            reports,
          },
        ];
      }
      case "briefings": {
        const params: unknown[] = [clubId];
        const period = this.periodClause(
          params,
          "briefing_date",
          start,
          end,
        );
        return this.query(
          `SELECT status, COUNT(*)::int AS count
           FROM cmd_briefings
           WHERE club_id = $1 ${period}
           GROUP BY status ORDER BY status`,
          params,
        );
      }
      case "calendar-events": {
        const params: unknown[] = [clubId];
        const period = this.periodClause(
          params,
          "starts_at",
          start,
          end,
        );
        const byStatus = await this.query(
          `SELECT status, COUNT(*)::int AS count
           FROM cmd_calendar_events
           WHERE club_id = $1 ${period}
           GROUP BY status ORDER BY status`,
          params,
        );
        const upcomingParams: unknown[] = [clubId];
        const upcomingPeriod = this.periodClause(
          upcomingParams,
          "starts_at",
          start,
          end,
        );
        const upcoming = await this.query(
          `SELECT COUNT(*)::int AS count
           FROM cmd_calendar_events
           WHERE club_id = $1 AND status = 'scheduled'
             AND starts_at > now() ${upcomingPeriod}`,
          upcomingParams,
        );
        return [
          ...byStatus,
          {
            status: "upcoming",
            count: Number(upcoming[0]?.count ?? 0),
          },
        ];
      }
      case "notifications": {
        const params: unknown[] = [clubId];
        const period = this.periodClause(
          params,
          "created_at",
          start,
          end,
        );
        const byStatus = await this.query(
          `SELECT status, COUNT(*)::int AS count
           FROM cmd_notifications
           WHERE club_id = $1 ${period}
           GROUP BY status ORDER BY status`,
          params,
        );
        const severityParams: unknown[] = [clubId];
        const severityPeriod = this.periodClause(
          severityParams,
          "created_at",
          start,
          end,
        );
        const bySeverity = await this.query(
          `SELECT severity, COUNT(*)::int AS count
           FROM cmd_notifications
           WHERE club_id = $1 ${severityPeriod}
           GROUP BY severity ORDER BY severity`,
          severityParams,
        );
        return [
          ...byStatus,
          ...bySeverity.map((row) => ({
            ...row,
            dimension: "severity",
          })),
        ];
      }
      case "kpis": {
        const params: unknown[] = [clubId];
        const period = this.periodClause(
          params,
          "created_at",
          start,
          end,
        );
        const byStatus = await this.query(
          `SELECT status, COUNT(*)::int AS count
           FROM cmd_kpis
           WHERE club_id = $1 ${period}
           GROUP BY status ORDER BY status`,
          params,
        );
        const targetParams: unknown[] = [clubId];
        const targetPeriod = this.periodClause(
          targetParams,
          "created_at",
          start,
          end,
        );
        const targetMet = await this.query(
          `SELECT COUNT(*)::int AS count
           FROM cmd_kpis
           WHERE club_id = $1
             AND target_value IS NOT NULL
             AND current_value IS NOT NULL
             AND current_value >= target_value
             ${targetPeriod}`,
          targetParams,
        );
        return [
          ...byStatus,
          {
            status: "target_met",
            count: Number(targetMet[0]?.count ?? 0),
          },
        ];
      }
      case "widgets": {
        const params: unknown[] = [clubId];
        const period = this.periodClause(
          params,
          "created_at",
          start,
          end,
        );
        return this.query(
          `SELECT widget_type, status, COUNT(*)::int AS count
           FROM cmd_widgets
           WHERE club_id = $1 ${period}
           GROUP BY widget_type, status
           ORDER BY widget_type, status`,
          params,
        );
      }
      default:
        throw unsupportedReportType(reportType);
    }
  }
}

export async function getReportService(): Promise<ReportService> {
  return new ReportService(await getDatabaseClient());
}
