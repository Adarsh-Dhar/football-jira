import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RelocationCasesRepository,
  toRelocationCases,
} from "../repositories/relocation-cases.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  relocationCasesNotFound,
  relocationCasesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRelocationCasesEvent, relocationCasesEventNames } from "../events/index.ts";
import {
  RELOCATION_CASES_STATUSES,
  RELOCATION_CASES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RelocationCasesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRelocationCasesInput {
  personId: string;
  personType: string;
  arrivalOn?: string;
}

export interface UpdateRelocationCasesInput {
  personId?: string;
  personType?: string;
  arrivalOn?: string;
  status?: string;
}


export class RelocationCasesService {
  private readonly repo: RelocationCasesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RelocationCasesRepository(db);
  }

  async list(clubId: string, query: RelocationCasesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RELOCATION_CASES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown relocation-cases status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRelocationCases), total, page, limit);
  }

  async get(clubId: string, relocation_casesId: string) {
    const row = await this.repo.findById(clubId, relocation_casesId);
    if (!row) {
      throw relocationCasesNotFound(relocation_casesId);
    }
    return toRelocationCases(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRelocationCasesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RelocationCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        personId: input.personId,
        personType: input.personType,
        arrivalOn: input.arrivalOn,
      });

      await outbox.append(
        createRelocationCasesEvent(
          "created",
          toRelocationCases(row),
          domainEventMeta(clubId, actorId, "relocation_cases", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRelocationCases(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    relocation_casesId: string,
    fields: UpdateRelocationCasesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, relocation_casesId);
    if (!existing) {
      throw relocationCasesNotFound(relocation_casesId);
    }

    if (fields.status !== undefined) {
      if (!RELOCATION_CASES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown relocation-cases status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RELOCATION_CASES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw relocationCasesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RelocationCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, relocation_casesId, {
        personId: fields.personId,
        personType: fields.personType,
        arrivalOn: fields.arrivalOn,
        status: fields.status,
      });
      if (!row) {
        throw relocationCasesNotFound(relocation_casesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "relocation_cases",
        relocation_casesId,
        correlationId,
      );
      const mapped = toRelocationCases(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRelocationCasesEvent(
            fields.status as keyof typeof relocationCasesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRelocationCasesEvent(
          "updated",
          { relocation_casesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRelocationCases(updated);
  }

}

export async function getRelocationCasesService(): Promise<RelocationCasesService> {
  return new RelocationCasesService(await getDatabaseClient());
}
