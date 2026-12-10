import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DisciplinaryCasesRepository,
  toDisciplinaryCases,
} from "../repositories/disciplinary-cases.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  disciplinaryCasesNotFound,
  disciplinaryCasesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDisciplinaryCasesEvent, disciplinaryCasesEventNames } from "../events/index.ts";
import {
  DISCIPLINARY_CASES_STATUSES,
  DISCIPLINARY_CASES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DisciplinaryCasesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDisciplinaryCasesInput {
  staffId: string;
  summary: string;
  openedOn?: string;
}

export interface UpdateDisciplinaryCasesInput {
  staffId?: string;
  summary?: string;
  openedOn?: string;
  status?: string;
}


export class DisciplinaryCasesService {
  private readonly repo: DisciplinaryCasesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DisciplinaryCasesRepository(db);
  }

  async list(clubId: string, query: DisciplinaryCasesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DISCIPLINARY_CASES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown disciplinary-cases status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDisciplinaryCases), total, page, limit);
  }

  async get(clubId: string, disciplinary_casesId: string) {
    const row = await this.repo.findById(clubId, disciplinary_casesId);
    if (!row) {
      throw disciplinaryCasesNotFound(disciplinary_casesId);
    }
    return toDisciplinaryCases(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDisciplinaryCasesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DisciplinaryCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        summary: input.summary,
        openedOn: input.openedOn,
      });

      await outbox.append(
        createDisciplinaryCasesEvent(
          "created",
          toDisciplinaryCases(row),
          domainEventMeta(clubId, actorId, "disciplinary_cases", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDisciplinaryCases(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    disciplinary_casesId: string,
    fields: UpdateDisciplinaryCasesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, disciplinary_casesId);
    if (!existing) {
      throw disciplinaryCasesNotFound(disciplinary_casesId);
    }

    if (fields.status !== undefined) {
      if (!DISCIPLINARY_CASES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown disciplinary-cases status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DISCIPLINARY_CASES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw disciplinaryCasesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DisciplinaryCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, disciplinary_casesId, {
        staffId: fields.staffId,
        summary: fields.summary,
        openedOn: fields.openedOn,
        status: fields.status,
      });
      if (!row) {
        throw disciplinaryCasesNotFound(disciplinary_casesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "disciplinary_cases",
        disciplinary_casesId,
        correlationId,
      );
      const mapped = toDisciplinaryCases(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDisciplinaryCasesEvent(
            fields.status as keyof typeof disciplinaryCasesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDisciplinaryCasesEvent(
          "updated",
          { disciplinary_casesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDisciplinaryCases(updated);
  }

}

export async function getDisciplinaryCasesService(): Promise<DisciplinaryCasesService> {
  return new DisciplinaryCasesService(await getDatabaseClient());
}
