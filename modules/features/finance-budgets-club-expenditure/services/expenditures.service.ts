import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExpendituresRepository,
  toExpenditures,
} from "../repositories/expenditures.repository.ts";
import { BudgetLinesRepository } from "../repositories/budget-lines.repository.ts";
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
  budgetLineId?: string;
}

export interface UpdateExpendituresInput {
  category?: string;
  amount?: number;
  incurredOn?: string;
  matchweekRef?: string;
  budgetId?: string;
  budgetLineId?: string | null;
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
      const lines = new BudgetLinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      let budgetId = input.budgetId;
      let budgetLineId: string | undefined;
      if (input.budgetLineId) {
        const line = await lines.findById(clubId, input.budgetLineId);
        if (!line) {
          throw invalidInput("Budget line not found for this club");
        }
        if (input.budgetId && input.budgetId !== line.budget_id) {
          throw invalidInput(
            "Budget line does not belong to the selected budget",
          );
        }
        budgetId = line.budget_id;
        budgetLineId = line.id;
      }

      const row = await repo.create({
        clubId,
        category: input.category,
        amount: input.amount,
        incurredOn: input.incurredOn,
        matchweekRef: input.matchweekRef,
        budgetId,
        budgetLineId,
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
      const lines = new BudgetLinesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      let budgetId = fields.budgetId;
      let budgetLineId = fields.budgetLineId;

      if (typeof budgetLineId === "string") {
        const line = await lines.findById(clubId, budgetLineId);
        if (!line) {
          throw invalidInput("Budget line not found for this club");
        }
        const effectiveBudget = budgetId ?? existing.budget_id;
        if (effectiveBudget && effectiveBudget !== line.budget_id) {
          throw invalidInput(
            "Budget line does not belong to the selected budget",
          );
        }
        budgetId = line.budget_id;
        budgetLineId = line.id;
      } else if (budgetLineId === undefined && budgetId !== undefined) {
        // Budget is changing but the line assignment is untouched:
        // the existing line must belong to the new budget.
        if (existing.budget_line_id) {
          const line = await lines.findById(
            clubId,
            existing.budget_line_id,
          );
          if (line && line.budget_id !== budgetId) {
            throw invalidInput(
              "Cannot move expenditure to a budget that does not contain its budget line",
            );
          }
        }
      }
      // budgetLineId === null explicitly clears the allocation.

      const row = await repo.update(clubId, expendituresId, {
        category: fields.category,
        amount: fields.amount,
        incurredOn: fields.incurredOn,
        matchweekRef: fields.matchweekRef,
        budgetId,
        budgetLineId,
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
