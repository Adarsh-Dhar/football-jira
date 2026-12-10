import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SafeguardingCasesRepository,
  toSafeguardingCases,
} from "../repositories/safeguarding-cases.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  safeguardingCasesNotFound,
  safeguardingCasesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSafeguardingCasesEvent, safeguardingCasesEventNames } from "../events/index.ts";
import {
  SAFEGUARDING_CASES_STATUSES,
  SAFEGUARDING_CASES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SafeguardingCasesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSafeguardingCasesInput {
  caseRef: string;
  summary?: string;
  reportedOn?: string;
}

export interface UpdateSafeguardingCasesInput {
  caseRef?: string;
  summary?: string;
  reportedOn?: string;
  status?: string;
}


export class SafeguardingCasesService {
  private readonly repo: SafeguardingCasesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SafeguardingCasesRepository(db);
  }

  async list(clubId: string, query: SafeguardingCasesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SAFEGUARDING_CASES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown safeguarding-cases status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSafeguardingCases), total, page, limit);
  }

  async get(clubId: string, safeguarding_casesId: string) {
    const row = await this.repo.findById(clubId, safeguarding_casesId);
    if (!row) {
      throw safeguardingCasesNotFound(safeguarding_casesId);
    }
    return toSafeguardingCases(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSafeguardingCasesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SafeguardingCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        caseRef: input.caseRef,
        summary: input.summary,
        reportedOn: input.reportedOn,
      });

      await outbox.append(
        createSafeguardingCasesEvent(
          "created",
          toSafeguardingCases(row),
          domainEventMeta(clubId, actorId, "safeguarding_cases", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSafeguardingCases(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    safeguarding_casesId: string,
    fields: UpdateSafeguardingCasesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, safeguarding_casesId);
    if (!existing) {
      throw safeguardingCasesNotFound(safeguarding_casesId);
    }

    if (fields.status !== undefined) {
      if (!SAFEGUARDING_CASES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown safeguarding-cases status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SAFEGUARDING_CASES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw safeguardingCasesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SafeguardingCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, safeguarding_casesId, {
        caseRef: fields.caseRef,
        summary: fields.summary,
        reportedOn: fields.reportedOn,
        status: fields.status,
      });
      if (!row) {
        throw safeguardingCasesNotFound(safeguarding_casesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "safeguarding_cases",
        safeguarding_casesId,
        correlationId,
      );
      const mapped = toSafeguardingCases(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSafeguardingCasesEvent(
            fields.status as keyof typeof safeguardingCasesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSafeguardingCasesEvent(
          "updated",
          { safeguarding_casesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSafeguardingCases(updated);
  }

}

export async function getSafeguardingCasesService(): Promise<SafeguardingCasesService> {
  return new SafeguardingCasesService(await getDatabaseClient());
}
