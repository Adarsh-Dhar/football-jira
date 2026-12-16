import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BudgetLinesRepository,
  toBudgetLines,
} from "../repositories/budget-lines.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  budgetLinesNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBudgetLinesEvent, budgetLinesEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface BudgetLinesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBudgetLinesInput {
  budgetId: string;
  category: string;
  plannedAmount: number;
}

export interface UpdateBudgetLinesInput {
  budgetId?: string;
  category?: string;
  plannedAmount?: number;
}


export class BudgetLinesService {
  private readonly repo: BudgetLinesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BudgetLinesRepository(db);
  }

  async list(clubId: string, query: BudgetLinesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    const spent = await this.repo.spentTotalsByLine(
      clubId,
      rows.map((row) => row.id),
    );

    return paginatedResult(
      rows.map((row) => ({
        ...toBudgetLines(row),
        spentAmount: spent[row.id] ?? 0,
      })),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, budget_linesId: string) {
    const row = await this.repo.findById(clubId, budget_linesId);
    if (!row) {
      throw budgetLinesNotFound(budget_linesId);
    }
    const spent = await this.repo.spentTotalsByLine(clubId, [row.id]);
    return { ...toBudgetLines(row), spentAmount: spent[row.id] ?? 0 };
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBudgetLinesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetLinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        budgetId: input.budgetId,
        category: input.category,
        plannedAmount: input.plannedAmount,
      });

      await outbox.append(
        createBudgetLinesEvent(
          "created",
          toBudgetLines(row),
          domainEventMeta(clubId, actorId, "budget_lines", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBudgetLines(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    budget_linesId: string,
    fields: UpdateBudgetLinesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, budget_linesId);
    if (!existing) {
      throw budgetLinesNotFound(budget_linesId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BudgetLinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, budget_linesId, {
        budgetId: fields.budgetId,
        category: fields.category,
        plannedAmount: fields.plannedAmount,
      });
      if (!row) {
        throw budgetLinesNotFound(budget_linesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "budget_lines",
        budget_linesId,
        correlationId,
      );
      const mapped = toBudgetLines(row);



      await outbox.append(
        createBudgetLinesEvent(
          "updated",
          { budget_linesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBudgetLines(updated);
  }

}

export async function getBudgetLinesService(): Promise<BudgetLinesService> {
  return new BudgetLinesService(await getDatabaseClient());
}
