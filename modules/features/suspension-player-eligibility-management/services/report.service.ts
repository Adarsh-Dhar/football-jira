import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReportRepository,
  toReport,
} from "../repositories/report.repository.ts";
import {
  EligibilityCheckRepository,
  toEligibilityCheck,
} from "../repositories/eligibility-check.repository.ts";
import {
  SuspensionRepository,
  toSuspension,
} from "../repositories/suspension.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { reportNotFound, reportInvalidTransition } from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createReportEvent } from "../events/index.ts";
import {
  REPORT_STATUSES,
  REPORT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ReportListQuery {
  fixtureId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateReportInput {
  title: string;
  fixtureId?: string;
}

export interface UpdateReportInput {
  title?: string;
  fixtureId?: string;
  status?: string;
}

export class ReportService {
  private readonly reports: ReportRepository;

  constructor(private readonly db: SqlClient) {
    this.reports = new ReportRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !REPORT_STATUSES.includes(
        status as (typeof REPORT_STATUSES)[number],
      )
    ) {
      throw invalidInput(`Unknown report status: ${status}`);
    }
  }

  async list(clubId: string, query: ReportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status) {
      this.assertStatus(query.status);
    }

    const { rows, total } = await this.reports.list(clubId, {
      fixtureId: query.fixtureId,
      status: query.status,
      page,
      limit,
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
    const report = await withTransaction(this.db, async (tx) => {
      const repo = new ReportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        fixtureId: input.fixtureId,
        status: "requested",
      });

      await outbox.append(
        createReportEvent(
          "created",
          toReport(row),
          domainEventMeta(
            clubId,
            actorId,
            "report",
            row.id,
            correlationId,
          ),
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
    fields: UpdateReportInput,
    correlationId?: string,
  ) {
    const existing = await this.reports.findById(clubId, reportId);
    if (!existing) {
      throw reportNotFound(reportId);
    }

    if (existing.status === "generated") {
      // Generated reports are immutable.
      throw reportInvalidTransition({
        reason: "Report is already generated",
      });
    }

    if (fields.status !== undefined) {
      this.assertStatus(fields.status);
      if (
        fields.status !== existing.status &&
        !isValidTransition(
          REPORT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw reportInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, reportId, {
        title: fields.title,
        fixtureId: fields.fixtureId,
        status: fields.status,
      });
      if (!row) {
        throw reportNotFound(reportId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "report",
        reportId,
        correlationId,
      );
      const mapped = toReport(row);

      if (fields.status === "generated" && existing.status !== "generated") {
        await outbox.append(
          createReportEvent("generated", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createReportEvent(
            "updated",
            { reportId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }
      return row;
    });

    return toReport(updated);
  }

  /**
   * Generate a requested report: aggregates the fixture's
   * eligibility verdicts (or the club's suspension picture
   * when no fixture is attached), marks the report generated
   * and publishes the summary in the generated event.
   */
  async generate(
    clubId: string,
    actorId: string | undefined,
    reportId: string,
    correlationId?: string,
  ) {
    const existing = await this.reports.findById(clubId, reportId);
    if (!existing) {
      throw reportNotFound(reportId);
    }
    if (existing.status !== "requested") {
      throw reportInvalidTransition({
        from: existing.status,
        to: "generated",
      });
    }

    const checks = new EligibilityCheckRepository(this.db);
    const suspensions = new SuspensionRepository(this.db);

    const summary: Record<string, unknown> = {
      generatedAt: new Date().toISOString(),
    };

    if (existing.fixture_id) {
      const { rows: fixtureChecks } = await checks.list(clubId, {
        fixtureId: existing.fixture_id,
        page: 1,
        limit: 500,
      });
      summary.checks = fixtureChecks.map(toEligibilityCheck);
      summary.ineligible = fixtureChecks.filter(
        (c) => c.status === "ineligible",
      ).length;
      summary.warnings = fixtureChecks.filter(
        (c) => c.status === "warning",
      ).length;
    } else {
      const { rows: activeSuspensions } = await suspensions.list(
        clubId,
        { status: "active", page: 1, limit: 500 },
      );
      summary.activeSuspensions = activeSuspensions.map(toSuspension);
    }

    const report = await withTransaction(this.db, async (tx) => {
      const repo = new ReportRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, reportId, {
        status: "generated",
      });
      if (!row) {
        throw reportNotFound(reportId);
      }

      await outbox.append(
        createReportEvent(
          "generated",
          { report: toReport(row), summary },
          domainEventMeta(
            clubId,
            actorId,
            "report",
            reportId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return { ...toReport(report), summary };
  }
}

export async function getReportService(): Promise<ReportService> {
  return new ReportService(await getDatabaseClient());
}
