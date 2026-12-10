import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AdminReportsRepository,
  toAdminReports,
} from "../repositories/admin-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  adminReportsNotFound,
  adminReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAdminReportsEvent, adminReportsEventNames } from "../events/index.ts";
import {
  ADMIN_REPORTS_STATUSES,
  ADMIN_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AdminReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAdminReportsInput {
  title: string;
  periodStart?: string;
  periodEnd?: string;
}

export interface UpdateAdminReportsInput {
  title?: string;
  periodStart?: string;
  periodEnd?: string;
  status?: string;
}


export class AdminReportsService {
  private readonly repo: AdminReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AdminReportsRepository(db);
  }

  async list(clubId: string, query: AdminReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ADMIN_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown admin-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAdminReports), total, page, limit);
  }

  async get(clubId: string, admin_reportsId: string) {
    const row = await this.repo.findById(clubId, admin_reportsId);
    if (!row) {
      throw adminReportsNotFound(admin_reportsId);
    }
    return toAdminReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAdminReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AdminReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
      });

      await outbox.append(
        createAdminReportsEvent(
          "created",
          toAdminReports(row),
          domainEventMeta(clubId, actorId, "admin_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAdminReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    admin_reportsId: string,
    fields: UpdateAdminReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, admin_reportsId);
    if (!existing) {
      throw adminReportsNotFound(admin_reportsId);
    }

    if (fields.status !== undefined) {
      if (!ADMIN_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown admin-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ADMIN_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw adminReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AdminReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, admin_reportsId, {
        title: fields.title,
        periodStart: fields.periodStart,
        periodEnd: fields.periodEnd,
        status: fields.status,
      });
      if (!row) {
        throw adminReportsNotFound(admin_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "admin_reports",
        admin_reportsId,
        correlationId,
      );
      const mapped = toAdminReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAdminReportsEvent(
            fields.status as keyof typeof adminReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAdminReportsEvent(
          "updated",
          { admin_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAdminReports(updated);
  }

}

export async function getAdminReportsService(): Promise<AdminReportsService> {
  return new AdminReportsService(await getDatabaseClient());
}
