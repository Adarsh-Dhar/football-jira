import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ScoutingReportsRepository,
  toScoutingReports,
} from "../repositories/scouting-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  scoutingReportsNotFound,
  scoutingReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createScoutingReportsEvent, scoutingReportsEventNames } from "../events/index.ts";
import {
  SCOUTING_REPORTS_STATUSES,
  SCOUTING_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ScoutingReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateScoutingReportsInput {
  title: string;
  targetId?: string;
  authorId?: string;
  technical?: string;
  tactical?: string;
  summary?: string;
}

export interface UpdateScoutingReportsInput {
  title?: string;
  targetId?: string;
  authorId?: string;
  technical?: string;
  tactical?: string;
  summary?: string;
  status?: string;
}


export class ScoutingReportsService {
  private readonly repo: ScoutingReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutingReportsRepository(db);
  }

  async list(clubId: string, query: ScoutingReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SCOUTING_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown scouting-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toScoutingReports), total, page, limit);
  }

  async get(clubId: string, scouting_reportsId: string) {
    const row = await this.repo.findById(clubId, scouting_reportsId);
    if (!row) {
      throw scoutingReportsNotFound(scouting_reportsId);
    }
    return toScoutingReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateScoutingReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        targetId: input.targetId,
        authorId: input.authorId,
        technical: input.technical,
        tactical: input.tactical,
        summary: input.summary,
      });

      await outbox.append(
        createScoutingReportsEvent(
          "created",
          toScoutingReports(row),
          domainEventMeta(clubId, actorId, "scouting_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toScoutingReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    scouting_reportsId: string,
    fields: UpdateScoutingReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, scouting_reportsId);
    if (!existing) {
      throw scoutingReportsNotFound(scouting_reportsId);
    }

    if (fields.status !== undefined) {
      if (!SCOUTING_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown scouting-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SCOUTING_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw scoutingReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_reportsId, {
        title: fields.title,
        targetId: fields.targetId,
        authorId: fields.authorId,
        technical: fields.technical,
        tactical: fields.tactical,
        summary: fields.summary,
        status: fields.status,
      });
      if (!row) {
        throw scoutingReportsNotFound(scouting_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "scouting_reports",
        scouting_reportsId,
        correlationId,
      );
      const mapped = toScoutingReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createScoutingReportsEvent(
            fields.status as keyof typeof scoutingReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createScoutingReportsEvent(
          "updated",
          { scouting_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toScoutingReports(updated);
  }
  /** submit -> submitted */
  async submit(
    clubId: string,
    actorId: string | undefined,
    scouting_reportsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      scouting_reportsId,
      "submitted",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    scouting_reportsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, scouting_reportsId);
    if (!existing) {
      throw scoutingReportsNotFound(scouting_reportsId);
    }
    if (
      !isValidTransition(
        SCOUTING_REPORTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw scoutingReportsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_reportsId, {
        status: targetStatus,
      });
      if (!row) {
        throw scoutingReportsNotFound(scouting_reportsId);
      }

      await outbox.append(
        createScoutingReportsEvent(
          targetStatus as keyof typeof scoutingReportsEventNames,
          toScoutingReports(row),
          domainEventMeta(
            clubId,
            actorId,
            "scouting_reports",
            scouting_reportsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toScoutingReports(updated);
  }

}

export async function getScoutingReportsService(): Promise<ScoutingReportsService> {
  return new ScoutingReportsService(await getDatabaseClient());
}
