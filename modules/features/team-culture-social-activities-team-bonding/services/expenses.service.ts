import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExpensesRepository,
  toExpenses,
} from "../repositories/expenses.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  expensesNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createExpensesEvent, expensesEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface ExpensesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateExpensesInput {
  eventId: string;
  description: string;
  amount: number;
}

export interface UpdateExpensesInput {
  eventId?: string;
  description?: string;
  amount?: number;
}


export class ExpensesService {
  private readonly repo: ExpensesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ExpensesRepository(db);
  }

  async list(clubId: string, query: ExpensesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toExpenses), total, page, limit);
  }

  async get(clubId: string, expensesId: string) {
    const row = await this.repo.findById(clubId, expensesId);
    if (!row) {
      throw expensesNotFound(expensesId);
    }
    return toExpenses(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateExpensesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ExpensesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        description: input.description,
        amount: input.amount,
      });

      await outbox.append(
        createExpensesEvent(
          "created",
          toExpenses(row),
          domainEventMeta(clubId, actorId, "expenses", row.id, correlationId),
        ),
      );
      return row;
    });

    return toExpenses(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    expensesId: string,
    fields: UpdateExpensesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, expensesId);
    if (!existing) {
      throw expensesNotFound(expensesId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExpensesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, expensesId, {
        eventId: fields.eventId,
        description: fields.description,
        amount: fields.amount,
      });
      if (!row) {
        throw expensesNotFound(expensesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "expenses",
        expensesId,
        correlationId,
      );
      const mapped = toExpenses(row);



      await outbox.append(
        createExpensesEvent(
          "updated",
          { expensesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toExpenses(updated);
  }

}

export async function getExpensesService(): Promise<ExpensesService> {
  return new ExpensesService(await getDatabaseClient());
}
