import type { SqlClient } from "../../academy-youth-development/database/index.ts";

/**
 * FinancialReportGenerator computes the real financial position for a
 * club over a reporting period. Every figure is aggregated from the
 * live finance tables (budgets, budget lines, expenditures, purchase
 * requests, invoices, payments, expense reports and reimbursements)
 * inside the caller's transaction, so the persisted report_data is a
 * consistent snapshot rather than a hand-maintained status.
 */

export interface ReportPeriod {
  periodStart?: string | null;
  periodEnd?: string | null;
}

interface NumericRow {
  [key: string]: unknown;
}

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export class FinancialReportGenerator {
  constructor(private readonly db: SqlClient) {}

  /**
   * Build the report_data payload for a club. `from`/`to` are ISO
   * dates; missing bounds default to the full history.
   */
  async generate(clubId: string, period: ReportPeriod) {
    const from = period.periodStart ?? "1970-01-01";
    const to = period.periodEnd ?? "9999-12-31";

    const [
      budgets,
      budgetLines,
      expenditureByCategory,
      purchaseCommitments,
      invoiceSummary,
      invoiceByStatus,
      invoiceBySupplier,
      expenseReportSummary,
      supplierSpend,
      departmentSpend,
      paymentTotals,
      reimbursementTotals,
    ] = await Promise.all([
      this.budgets(clubId),
      this.budgetLines(clubId),
      this.expenditureByCategory(clubId, from, to),
      this.purchaseCommitments(clubId, from, to),
      this.invoiceTotals(clubId, from, to),
      this.invoiceByStatus(clubId, from, to),
      this.invoiceBySupplier(clubId, from, to),
      this.expenseReportTotals(clubId, from, to),
      this.supplierSpend(clubId, from, to),
      this.departmentSpend(clubId, from, to),
      this.paymentTotals(clubId, from, to),
      this.reimbursementTotals(clubId, from, to),
    ]);

    const budgetAllocated = round2(
      budgets.reduce((sum, b) => sum + num(b.allocated), 0),
    );
    const expenditureTotal = round2(
      expenditureByCategory.reduce((sum, row) => sum + num(row.total), 0),
    );
    const commitmentsTotal = round2(
      purchaseCommitments.reduce((sum, row) => sum + num(row.total), 0),
    );

    return {
      generatedAt: new Date().toISOString(),
      period: { start: from, end: to },
      summary: {
        budgetAllocated,
        budgetExpenditure: expenditureTotal,
        remainingBudget: round2(budgetAllocated - expenditureTotal),
        purchaseCommitments: commitmentsTotal,
        invoicesTotal: invoiceSummary.total,
        invoicesPaid: invoiceSummary.paid,
        invoicesUnpaid: invoiceSummary.unpaid,
        invoicesOutstanding: invoiceSummary.outstanding,
        expenseReportsTotal: expenseReportSummary.total,
        expenseReportsReimbursed: expenseReportSummary.reimbursed,
        paymentsRecorded: paymentTotals.total,
        reimbursementsPaid: reimbursementTotals.total,
      },
      budgets,
      budgetLines,
      expenditureByCategory,
      purchaseCommitments,
      invoices: {
        totals: invoiceSummary,
        byStatus: invoiceByStatus,
        bySupplier: invoiceBySupplier,
      },
      expenseReports: expenseReportSummary,
      supplierSpend,
      departmentSpend,
    };
  }

  private async budgets(clubId: string) {
    const result = await this.db.query<NumericRow>(
      `SELECT b.id, b.name, b.fiscal_year, b.department_id, b.currency,
              b.status, b.amount::text AS amount,
              COALESCE(SUM(e.amount), 0)::text AS spent
       FROM fin_budgets b
       LEFT JOIN fin_expenditures e
         ON e.club_id = b.club_id AND e.budget_id = b.id
       WHERE b.club_id = $1
       GROUP BY b.id
       ORDER BY b.fiscal_year DESC, b.name`,
      [clubId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      fiscalYear: row.fiscal_year,
      departmentId: row.department_id ?? undefined,
      currency: row.currency ?? undefined,
      status: row.status,
      allocated: round2(num(row.amount)),
      spent: round2(num(row.spent)),
      remaining: round2(num(row.amount) - num(row.spent)),
    }));
  }

  private async budgetLines(clubId: string) {
    const result = await this.db.query<NumericRow>(
      `SELECT l.id, l.budget_id, l.category, l.planned_amount::text AS planned,
              b.name AS budget_name,
              COALESCE(SUM(e.amount), 0)::text AS spent
       FROM fin_budget_lines l
       JOIN fin_budgets b
         ON b.club_id = l.club_id AND b.id = l.budget_id
       LEFT JOIN fin_expenditures e
         ON e.club_id = l.club_id AND e.budget_id = l.budget_id
        AND e.category = l.category
       WHERE l.club_id = $1
       GROUP BY l.id, b.name
       ORDER BY b.name, l.category`,
      [clubId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      budgetId: row.budget_id,
      budgetName: row.budget_name,
      category: row.category,
      planned: round2(num(row.planned)),
      spent: round2(num(row.spent)),
      remaining: round2(num(row.planned) - num(row.spent)),
    }));
  }

  private async expenditureByCategory(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT category, COUNT(*)::int AS entries,
              COALESCE(SUM(amount), 0)::text AS total
       FROM fin_expenditures
       WHERE club_id = $1
         AND COALESCE(incurred_on, created_at::date) BETWEEN $2::date AND $3::date
       GROUP BY category
       ORDER BY total DESC`,
      [clubId, from, to],
    );
    return result.rows.map((row) => ({
      category: row.category,
      entries: num(row.entries),
      total: round2(num(row.total)),
    }));
  }

  private async purchaseCommitments(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT status, COUNT(*)::int AS requests,
              COALESCE(SUM(amount), 0)::text AS total
       FROM fin_purchase_requests
       WHERE club_id = $1
         AND created_at::date BETWEEN $2::date AND $3::date
       GROUP BY status
       ORDER BY status`,
      [clubId, from, to],
    );
    return result.rows.map((row) => ({
      status: row.status,
      requests: num(row.requests),
      total: round2(num(row.total)),
    }));
  }

  private async invoiceTotals(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT COUNT(*)::int AS count,
              COALESCE(SUM(amount), 0)::text AS total,
              COALESCE(SUM(amount_paid), 0)::text AS paid,
              COALESCE(SUM(amount - amount_paid), 0)::text AS outstanding
       FROM fin_invoices
       WHERE club_id = $1
         AND created_at::date BETWEEN $2::date AND $3::date`,
      [clubId, from, to],
    );
    const row = result.rows[0] ?? {};
    const total = round2(num(row.total));
    const paid = round2(num(row.paid));
    const outstanding = round2(Math.max(total - paid, 0));
    return {
      count: num(row.count),
      total,
      paid,
      unpaid: round2(total - paid),
      outstanding,
    };
  }

  private async invoiceByStatus(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT status, COUNT(*)::int AS count,
              COALESCE(SUM(amount), 0)::text AS total,
              COALESCE(SUM(amount - amount_paid), 0)::text AS outstanding
       FROM fin_invoices
       WHERE club_id = $1
         AND created_at::date BETWEEN $2::date AND $3::date
       GROUP BY status
       ORDER BY status`,
      [clubId, from, to],
    );
    return result.rows.map((row) => ({
      status: row.status,
      count: num(row.count),
      total: round2(num(row.total)),
      outstanding: round2(num(row.outstanding)),
    }));
  }

  private async invoiceBySupplier(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT COALESCE(s.name, 'Unassigned') AS supplier,
              COUNT(*)::int AS invoices,
              COALESCE(SUM(i.amount), 0)::text AS total,
              COALESCE(SUM(i.amount - i.amount_paid), 0)::text AS outstanding
       FROM fin_invoices i
       LEFT JOIN fin_suppliers s
         ON s.club_id = i.club_id AND s.id = i.supplier_id
       WHERE i.club_id = $1
         AND i.created_at::date BETWEEN $2::date AND $3::date
       GROUP BY supplier
       ORDER BY total DESC`,
      [clubId, from, to],
    );
    return result.rows.map((row) => ({
      supplier: row.supplier,
      invoices: num(row.invoices),
      total: round2(num(row.total)),
      outstanding: round2(num(row.outstanding)),
    }));
  }

  private async expenseReportTotals(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT status, COUNT(*)::int AS reports,
              COALESCE(SUM(total), 0)::text AS total
       FROM fin_expense_reports
       WHERE club_id = $1
         AND created_at::date BETWEEN $2::date AND $3::date
       GROUP BY status
       ORDER BY status`,
      [clubId, from, to],
    );
    const rows = result.rows.map((row) => ({
      status: row.status,
      reports: num(row.reports),
      total: round2(num(row.total)),
    }));
    return {
      byStatus: rows,
      total: round2(rows.reduce((sum, r) => sum + r.total, 0)),
      reimbursed: round2(
        rows
          .filter((r) => r.status === "reimbursed")
          .reduce((sum, r) => sum + r.total, 0),
      ),
    };
  }

  private async supplierSpend(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT s.id, s.name, s.category,
              COUNT(i.id)::int AS invoices,
              COALESCE(SUM(i.amount), 0)::text AS total
       FROM fin_suppliers s
       LEFT JOIN fin_invoices i
         ON i.club_id = s.club_id AND i.supplier_id = s.id
        AND i.created_at::date BETWEEN $2::date AND $3::date
       WHERE s.club_id = $1
       GROUP BY s.id
       ORDER BY total DESC`,
      [clubId, from, to],
    );
    return result.rows.map((row) => ({
      supplierId: row.id,
      name: row.name,
      category: row.category ?? undefined,
      invoices: num(row.invoices),
      total: round2(num(row.total)),
    }));
  }

  private async departmentSpend(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT b.department_id,
              COALESCE(SUM(b.amount), 0)::text AS allocated,
              COALESCE(SUM(e.amount), 0)::text AS spent
       FROM fin_budgets b
       LEFT JOIN fin_expenditures e
         ON e.club_id = b.club_id AND e.budget_id = b.id
        AND COALESCE(e.incurred_on, e.created_at::date)
            BETWEEN $2::date AND $3::date
       WHERE b.club_id = $1
       GROUP BY b.department_id
       ORDER BY allocated DESC`,
      [clubId, from, to],
    );
    return result.rows.map((row) => ({
      departmentId: row.department_id ?? undefined,
      allocated: round2(num(row.allocated)),
      spent: round2(num(row.spent)),
      remaining: round2(num(row.allocated) - num(row.spent)),
    }));
  }

  private async paymentTotals(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT COUNT(*)::int AS count,
              COALESCE(SUM(amount), 0)::text AS total
       FROM fin_payments
       WHERE club_id = $1 AND status = 'recorded'
         AND paid_on BETWEEN $2::date AND $3::date`,
      [clubId, from, to],
    );
    const row = result.rows[0] ?? {};
    return { count: num(row.count), total: round2(num(row.total)) };
  }

  private async reimbursementTotals(
    clubId: string,
    from: string,
    to: string,
  ) {
    const result = await this.db.query<NumericRow>(
      `SELECT COUNT(*)::int AS count,
              COALESCE(SUM(amount), 0)::text AS total
       FROM fin_expense_reimbursements
       WHERE club_id = $1 AND status = 'recorded'
         AND paid_on BETWEEN $2::date AND $3::date`,
      [clubId, from, to],
    );
    const row = result.rows[0] ?? {};
    return { count: num(row.count), total: round2(num(row.total)) };
  }
}
