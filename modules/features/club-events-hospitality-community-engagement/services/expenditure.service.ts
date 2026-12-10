import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExpenditureRepository,
  toExpenditure,
} from "../repositories/expenditure.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  expenditureNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createExpenditureEvent, expenditureEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface ExpenditureListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateExpenditureInput {
  eventId: string;
  description: string;
  amount: number;
  currency?: string;
}

export interface UpdateExpenditureInput {
  eventId?: string;
  description?: string;
  amount?: number;
  currency?: string;
}


export class ExpenditureService {
  private readonly repo: ExpenditureRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ExpenditureRepository(db);
  }

  async list(clubId: string, query: ExpenditureListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toExpenditure), total, page, limit);
  }

  async get(clubId: string, expenditureId: string) {
    const row = await this.repo.findById(clubId, expenditureId);
    if (!row) {
      throw expenditureNotFound(expenditureId);
    }
    return toExpenditure(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateExpenditureInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ExpenditureRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        description: input.description,
        amount: input.amount,
        currency: input.currency,
      });

      await outbox.append(
        createExpenditureEvent(
          "created",
          toExpenditure(row),
          domainEventMeta(clubId, actorId, "expenditure", row.id, correlationId),
        ),
      );
      return row;
    });

    return toExpenditure(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    expenditureId: string,
    fields: UpdateExpenditureInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, expenditureId);
    if (!existing) {
      throw expenditureNotFound(expenditureId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExpenditureRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, expenditureId, {
        eventId: fields.eventId,
        description: fields.description,
        amount: fields.amount,
        currency: fields.currency,
      });
      if (!row) {
        throw expenditureNotFound(expenditureId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "expenditure",
        expenditureId,
        correlationId,
      );
      const mapped = toExpenditure(row);



      await outbox.append(
        createExpenditureEvent(
          "updated",
          { expenditureId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toExpenditure(updated);
  }

}

export async function getExpenditureService(): Promise<ExpenditureService> {
  return new ExpenditureService(await getDatabaseClient());
}
