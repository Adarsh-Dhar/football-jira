import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExpendituresRepository,
  toExpenditures,
} from "../repositories/expenditures.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  expendituresNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createExpendituresEvent, expendituresEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface ExpendituresListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateExpendituresInput {
  category: string;
  amount: number;
  incurredOn?: string;
  matchweekRef?: string;
  budgetId?: string;
}

export interface UpdateExpendituresInput {
  category?: string;
  amount?: number;
  incurredOn?: string;
  matchweekRef?: string;
  budgetId?: string;
}


export class ExpendituresService {
  private readonly repo: ExpendituresRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ExpendituresRepository(db);
  }

  async list(clubId: string, query: ExpendituresListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toExpenditures), total, page, limit);
  }

  async get(clubId: string, expendituresId: string) {
    const row = await this.repo.findById(clubId, expendituresId);
    if (!row) {
      throw expendituresNotFound(expendituresId);
    }
    return toExpenditures(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateExpendituresInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ExpendituresRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        category: input.category,
        amount: input.amount,
        incurredOn: input.incurredOn,
        matchweekRef: input.matchweekRef,
        budgetId: input.budgetId,
      });

      await outbox.append(
        createExpendituresEvent(
          "created",
          toExpenditures(row),
          domainEventMeta(clubId, actorId, "expenditures", row.id, correlationId),
        ),
      );
      return row;
    });

    return toExpenditures(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    expendituresId: string,
    fields: UpdateExpendituresInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, expendituresId);
    if (!existing) {
      throw expendituresNotFound(expendituresId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExpendituresRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, expendituresId, {
        category: fields.category,
        amount: fields.amount,
        incurredOn: fields.incurredOn,
        matchweekRef: fields.matchweekRef,
        budgetId: fields.budgetId,
      });
      if (!row) {
        throw expendituresNotFound(expendituresId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "expenditures",
        expendituresId,
        correlationId,
      );
      const mapped = toExpenditures(row);



      await outbox.append(
        createExpendituresEvent(
          "updated",
          { expendituresId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toExpenditures(updated);
  }

}

export async function getExpendituresService(): Promise<ExpendituresService> {
  return new ExpendituresService(await getDatabaseClient());
}
