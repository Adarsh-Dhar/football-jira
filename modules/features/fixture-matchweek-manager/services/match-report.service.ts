import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FixtureRepository,
} from "../repositories/fixture.repository.ts";
import {
  MatchReportRepository,
  toMatchReport,
} from "../repositories/match-report.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fixtureNotFound,
  matchReportNotFound,
  matchReportInvalidTransition,
  matchReportFixtureNotReady,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchReportEvent } from "../events/index.ts";
import {
  MATCH_REPORT_STATUSES,
  MATCH_REPORT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchReportListQuery {
  status?: string;
  fixtureId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchReportInput {
  fixtureId: string;
  summary?: string;
  score?: string;
}

export interface UpdateMatchReportInput {
  summary?: string;
  score?: string;
  status?: string;
}

export class MatchReportService {
  private readonly reports: MatchReportRepository;
  private readonly fixtures: FixtureRepository;

  constructor(private readonly db: SqlClient) {
    this.reports = new MatchReportRepository(db);
    this.fixtures = new FixtureRepository(db);
  }

  async list(clubId: string, query: MatchReportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCH_REPORT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown report status: ${query.status}`);
    }

    const { rows, total } = await this.reports.list(clubId, {
      status: query.status,
      fixtureId: query.fixtureId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchReport), total, page, limit);
  }

  async get(clubId: string, reportId: string) {
    const row = await this.reports.findById(clubId, reportId);
    if (!row) {
      throw matchReportNotFound(reportId);
    }
    return toMatchReport(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchReportInput,
    correlationId?: string,
  ) {
    const fixture = await this.fixtures.findById(clubId, input.fixtureId);
    if (!fixture) {
      throw fixtureNotFound(input.fixtureId);
    }

    const existing = await this.reports.findByFixture(
      clubId,
      input.fixtureId,
    );
    if (existing) {
      throw invalidInput(
        "A match report already exists for this fixture",
        { fixtureId: input.fixtureId, reportId: existing.id },
      );
    }

    const report = await this.reports.create({
      clubId,
      fixtureId: input.fixtureId,
      summary: input.summary,
      score: input.score,
    });

    await new EventOutboxWriter(this.db).append(
      createMatchReportEvent(
        "created",
        toMatchReport(report),
        domainEventMeta(clubId, actorId, "match_report", report.id, correlationId),
      ),
    );

    return toMatchReport(report);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    reportId: string,
    fields: UpdateMatchReportInput,
  ) {
    const existing = await this.reports.findById(clubId, reportId);
    if (!existing) {
      throw matchReportNotFound(reportId);
    }

    if (existing.status === "final") {
      throw matchReportInvalidTransition({
        reason: "Final match reports cannot be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!MATCH_REPORT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown report status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(MATCH_REPORT_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw matchReportInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
        if (fields.status === "final") {
          const fixture = await this.fixtures.findById(
            clubId,
            existing.fixture_id,
          );
          if (!fixture || fixture.status !== "played") {
            throw matchReportFixtureNotReady({
              fixtureId: existing.fixture_id,
              fixtureStatus: fixture?.status ?? "missing",
            });
          }
        }
      }
    }

    const updated = await this.reports.update(clubId, reportId, {
      summary: fields.summary,
      score: fields.score,
      status: fields.status,
    });
    if (!updated) {
      throw matchReportNotFound(reportId);
    }

    const meta = domainEventMeta(clubId, actorId, "match_report", reportId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "final" && existing.status !== "final") {
      await outbox.append(
        createMatchReportEvent("finalised", toMatchReport(updated), meta),
      );
    } else {
      await outbox.append(
        createMatchReportEvent(
          "updated",
          { reportId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toMatchReport(updated);
  }
}

export async function getMatchReportService(): Promise<MatchReportService> {
  return new MatchReportService(await getDatabaseClient());
}
