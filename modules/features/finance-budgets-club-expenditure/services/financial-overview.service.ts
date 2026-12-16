import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { FinancialOverviewRepository } from "../repositories/financial-overview.repository.ts";

export interface FinancialOverviewCurrency {
  currency: string;
  allocated: number;
  spent: number;
  openInvoices: number;
  pendingPurchases: number;
  expenseReports: number;
}

export interface FinancialOverviewLine {
  id: string;
  category?: string;
  planned: number;
  spent: number;
}

export interface FinancialOverviewBudget {
  id: string;
  name?: string;
  fiscalYear?: string;
  currency?: string;
  allocated: number;
  spent: number;
  unallocatedSpend: number;
  lines: FinancialOverviewLine[];
}

export interface FinancialOverview {
  currencies: FinancialOverviewCurrency[];
  budgets: FinancialOverviewBudget[];
  needsReconciliation: number;
}

interface CurrencyBucket {
  allocated: number;
  spent: number;
  openInvoices: number;
  pendingPurchases: number;
  expenseReports: number;
}

function emptyBucket(): CurrencyBucket {
  return {
    allocated: 0,
    spent: 0,
    openInvoices: 0,
    pendingPurchases: 0,
    expenseReports: 0,
  };
}

/**
 * Club-wide finance dashboard aggregate. All arithmetic happens in
 * PostgreSQL across every record; amounts are grouped strictly by
 * currency so a GBP figure is never added to an INR one. Records
 * that cannot be denominated are excluded from every total and
 * counted in needsReconciliation instead.
 */
export class FinancialOverviewService {
  private readonly repo: FinancialOverviewRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new FinancialOverviewRepository(db);
  }

  async overview(clubId: string): Promise<FinancialOverview> {
    const [
      budgetRows,
      spentByBudget,
      lineRows,
      spentByLine,
      openInvoices,
      purchases,
      expenses,
      unresolved,
    ] = await Promise.all([
      this.repo.budgets(clubId),
      this.repo.spentByBudget(clubId),
      this.repo.budgetLines(clubId),
      this.repo.spentByLine(clubId),
      this.repo.openInvoicesByCurrency(clubId),
      this.repo.purchaseCommitments(clubId),
      this.repo.expenseReportsByCurrency(clubId),
      this.repo.unresolvedCounts(clubId),
    ]);

    const buckets = new Map<string, CurrencyBucket>();
    const bucket = (currency: string): CurrencyBucket => {
      const key = currency.toUpperCase();
      let b = buckets.get(key);
      if (!b) {
        b = emptyBucket();
        buckets.set(key, b);
      }
      return b;
    };

    // Budget position: allocated comes from the budget rows,
    // actual spend from expenditures linked via budget_id.
    const budgets: FinancialOverviewBudget[] = budgetRows.map((row) => {
      const allocated = Number(row.amount ?? 0);
      const spent = spentByBudget.get(row.id) ?? 0;
      const currency = row.currency
        ? String(row.currency).toUpperCase()
        : undefined;
      if (currency) {
        const b = bucket(currency);
        b.allocated += allocated;
        b.spent += spent;
      }
      return {
        id: row.id,
        name: row.name ?? undefined,
        fiscalYear: row.fiscal_year ?? undefined,
        currency,
        allocated,
        spent,
        // Spend booked against the budget but not against any line.
        unallocatedSpend: 0, // filled below once line spend is known
        lines: [],
      };
    });
    const budgetById = new Map(budgets.map((b) => [b.id, b]));

    // Budget-line detail: planned vs actual per line, with the
    // budget-level remainder reported as unallocated spend.
    const linesByBudget = new Map<string, FinancialOverviewLine[]>();
    for (const line of lineRows) {
      const entry: FinancialOverviewLine = {
        id: line.id,
        category: line.category ?? undefined,
        planned: Number(line.planned_amount ?? 0),
        spent: spentByLine.get(line.id) ?? 0,
      };
      const list = linesByBudget.get(line.budget_id) ?? [];
      list.push(entry);
      linesByBudget.set(line.budget_id, list);
    }
    for (const budget of budgets) {
      const lines = linesByBudget.get(budget.id) ?? [];
      budget.lines = lines;
      const lineSpent = lines.reduce((t, l) => t + l.spent, 0);
      budget.unallocatedSpend = Math.max(budget.spent - lineSpent, 0);
    }

    for (const [currency, total] of openInvoices) {
      bucket(currency).openInvoices += total;
    }
    for (const [currency, total] of purchases.byCurrency) {
      bucket(currency).pendingPurchases += total;
    }
    for (const [currency, total] of expenses.byCurrency) {
      bucket(currency).expenseReports += total;
    }

    const needsReconciliation =
      unresolved.budgets +
      unresolved.expenditures +
      purchases.unresolvedCount +
      expenses.unresolvedCount;

    const currencies = [...buckets.entries()]
      .map(([currency, b]) => ({ currency, ...b }))
      .sort((a, b) => a.currency.localeCompare(b.currency));

    return { currencies, budgets, needsReconciliation };
  }
}

export async function getFinancialOverviewService(): Promise<FinancialOverviewService> {
  return new FinancialOverviewService(await getDatabaseClient());
}
