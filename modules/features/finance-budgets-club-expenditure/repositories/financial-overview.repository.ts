import type { SqlClient } from "../../academy-youth-development/database/index.ts";

/**
 * Read-only aggregate queries backing GET /overview. Every query is
 * scoped by club_id and runs across ALL matching rows in PostgreSQL -
 * the dashboard never truncates at a page size and re-sums in the
 * client.
 */
export class FinancialOverviewRepository {
  constructor(private readonly db: SqlClient) {}

  /** Every budget row, unpaginated. */
  async budgets(clubId: string): Promise<
    {
      id: string;
      name: string | null;
      fiscal_year: string | null;
      amount: string | number | null;
      currency: string | null;
      status: string;
    }[]
  > {
    const result = await this.db.query<{
      id: string;
      name: string | null;
      fiscal_year: string | null;
      amount: string | number | null;
      currency: string | null;
      status: string;
    }>(
      `SELECT id, name, fiscal_year, amount, currency, status
       FROM fin_budgets
       WHERE club_id = $1
       ORDER BY created_at DESC`,
      [clubId],
    );
    return result.rows;
  }

  /** Actual spend per budget, summed from linked expenditures. */
  async spentByBudget(clubId: string): Promise<Map<string, number>> {
    const result = await this.db.query<{
      budget_id: string;
      total: string | null;
    }>(
      `SELECT budget_id, COALESCE(SUM(amount), 0)::text AS total
       FROM fin_expenditures
       WHERE club_id = $1 AND budget_id IS NOT NULL
       GROUP BY budget_id`,
      [clubId],
    );
    return new Map(
      result.rows.map((row) => [row.budget_id, Number(row.total ?? 0)]),
    );
  }

  /** Every budget line, unpaginated. */
  async budgetLines(clubId: string): Promise<
    {
      id: string;
      budget_id: string;
      category: string | null;
      planned_amount: string | number | null;
    }[]
  > {
    const result = await this.db.query<{
      id: string;
      budget_id: string;
      category: string | null;
      planned_amount: string | number | null;
    }>(
      `SELECT id, budget_id, category, planned_amount
       FROM fin_budget_lines
       WHERE club_id = $1`,
      [clubId],
    );
    return result.rows;
  }

  /** Actual spend per budget line. */
  async spentByLine(clubId: string): Promise<Map<string, number>> {
    const result = await this.db.query<{
      budget_line_id: string;
      total: string | null;
    }>(
      `SELECT budget_line_id, COALESCE(SUM(amount), 0)::text AS total
       FROM fin_expenditures
       WHERE club_id = $1 AND budget_line_id IS NOT NULL
       GROUP BY budget_line_id`,
      [clubId],
    );
    return new Map(
      result.rows.map((row) => [row.budget_line_id, Number(row.total ?? 0)]),
    );
  }

  /**
   * Outstanding invoice exposure per currency. 'received',
   * 'approved' and 'partially_paid' invoices all represent money the
   * club still owes; 'paid' and 'disputed' do not.
   */
  async openInvoicesByCurrency(
    clubId: string,
  ): Promise<Map<string, number>> {
    const result = await this.db.query<{
      currency: string;
      total: string | null;
    }>(
      `SELECT currency, COALESCE(SUM(GREATEST(amount - amount_paid, 0)), 0)::text AS total
       FROM fin_invoices
       WHERE club_id = $1
         AND status IN ('received', 'approved', 'partially_paid')
       GROUP BY currency`,
      [clubId],
    );
    return new Map(
      result.rows.map((row) => [
        String(row.currency).toUpperCase(),
        Number(row.total ?? 0),
      ]),
    );
  }

  /**
   * Pending purchase commitments per currency. A request is
   * denominated by its own currency or, for legacy rows, by its
   * linked budget's. Returns the resolved-currency totals plus the
   * count of commitments whose currency cannot be determined.
   */
  async purchaseCommitments(clubId: string): Promise<{
    byCurrency: Map<string, number>;
    unresolvedCount: number;
  }> {
    const result = await this.db.query<{
      currency: string | null;
      total: string | null;
      count: string;
    }>(
      `SELECT COALESCE(pr.currency, b.currency) AS currency,
              COALESCE(SUM(pr.amount), 0)::text AS total,
              COUNT(*)::text AS count
       FROM fin_purchase_requests pr
       LEFT JOIN fin_budgets b
         ON b.id = pr.budget_id AND b.club_id = pr.club_id
       WHERE pr.club_id = $1
         AND pr.status IN ('submitted', 'approved', 'ordered')
       GROUP BY COALESCE(pr.currency, b.currency)`,
      [clubId],
    );
    const byCurrency = new Map<string, number>();
    let unresolvedCount = 0;
    for (const row of result.rows) {
      if (row.currency == null) {
        unresolvedCount += Number(row.count ?? 0);
        continue;
      }
      byCurrency.set(
        String(row.currency).toUpperCase(),
        Number(row.total ?? 0),
      );
    }
    return { byCurrency, unresolvedCount };
  }

  /** Expense-report totals per currency. */
  async expenseReportsByCurrency(
    clubId: string,
  ): Promise<{ byCurrency: Map<string, number>; unresolvedCount: number }> {
    const result = await this.db.query<{
      currency: string | null;
      total: string | null;
      count: string;
    }>(
      `SELECT currency,
              COALESCE(SUM(total), 0)::text AS total,
              COUNT(*)::text AS count
       FROM fin_expense_reports
       WHERE club_id = $1 AND total IS NOT NULL
       GROUP BY currency`,
      [clubId],
    );
    const byCurrency = new Map<string, number>();
    let unresolvedCount = 0;
    for (const row of result.rows) {
      if (row.currency == null) {
        unresolvedCount += Number(row.count ?? 0);
        continue;
      }
      byCurrency.set(
        String(row.currency).toUpperCase(),
        Number(row.total ?? 0),
      );
    }
    return { byCurrency, unresolvedCount };
  }

  /**
   * Records that feed the dashboard but cannot be denominated:
   * budgets without a currency and expenditures that resolve to no
   * budget currency (unlinked, or linked to a currency-less budget).
   */
  async unresolvedCounts(clubId: string): Promise<{
    budgets: number;
    expenditures: number;
  }> {
    const [budgets, expenditures] = await Promise.all([
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM fin_budgets
         WHERE club_id = $1 AND currency IS NULL`,
        [clubId],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM fin_expenditures e
         LEFT JOIN fin_budgets b
           ON b.id = e.budget_id AND b.club_id = e.club_id
         WHERE e.club_id = $1 AND b.currency IS NULL`,
        [clubId],
      ),
    ]);
    return {
      budgets: Number(budgets.rows[0]?.count ?? 0),
      expenditures: Number(expenditures.rows[0]?.count ?? 0),
    };
  }
}
