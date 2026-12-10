import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FinancialEducationRepository,
  toFinancialEducation,
} from "../repositories/financial-education.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  financialEducationNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createFinancialEducationEvent, financialEducationEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface FinancialEducationListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateFinancialEducationInput {
  title: string;
  sessionOn?: string;
}

export interface UpdateFinancialEducationInput {
  title?: string;
  sessionOn?: string;
}


export class FinancialEducationService {
  private readonly repo: FinancialEducationRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FinancialEducationRepository(db);
  }

  async list(clubId: string, query: FinancialEducationListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toFinancialEducation), total, page, limit);
  }

  async get(clubId: string, financial_educationId: string) {
    const row = await this.repo.findById(clubId, financial_educationId);
    if (!row) {
      throw financialEducationNotFound(financial_educationId);
    }
    return toFinancialEducation(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateFinancialEducationInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new FinancialEducationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        sessionOn: input.sessionOn,
      });

      await outbox.append(
        createFinancialEducationEvent(
          "created",
          toFinancialEducation(row),
          domainEventMeta(clubId, actorId, "financial_education", row.id, correlationId),
        ),
      );
      return row;
    });

    return toFinancialEducation(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    financial_educationId: string,
    fields: UpdateFinancialEducationInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, financial_educationId);
    if (!existing) {
      throw financialEducationNotFound(financial_educationId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new FinancialEducationRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, financial_educationId, {
        title: fields.title,
        sessionOn: fields.sessionOn,
      });
      if (!row) {
        throw financialEducationNotFound(financial_educationId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "financial_education",
        financial_educationId,
        correlationId,
      );
      const mapped = toFinancialEducation(row);



      await outbox.append(
        createFinancialEducationEvent(
          "updated",
          { financial_educationId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toFinancialEducation(updated);
  }

}

export async function getFinancialEducationService(): Promise<FinancialEducationService> {
  return new FinancialEducationService(await getDatabaseClient());
}
