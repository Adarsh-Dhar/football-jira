export const migration = {
  id: "017_add_currency_to_fin_expense_reports",
  name: "Add currency to fin_expense_reports with backfill",
  up: [
    // Expense reports carry a single currency; reimbursement
    // transactions inherit it so amounts in different currencies
    // can never be summed together.
    `ALTER TABLE fin_expense_reports
       ADD COLUMN currency text`,
    `ALTER TABLE fin_expense_reports
       ADD CONSTRAINT fin_expense_reports_currency_check
       CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$')`,
    // Backfill only where every recorded reimbursement already
    // agrees on one currency - ambiguous history stays NULL and
    // must be reconciled against club accounting records.
    `UPDATE fin_expense_reports er
       SET currency = source.currency
       FROM (
         SELECT
           expense_report_id,
           MIN(currency) AS currency
         FROM fin_expense_reimbursements
         WHERE status = 'recorded'
           AND currency IS NOT NULL
         GROUP BY expense_report_id
         HAVING COUNT(DISTINCT currency) = 1
       ) source
       WHERE er.id = source.expense_report_id
         AND er.currency IS NULL`,
    // Propagate the report currency to reimbursements that were
    // recorded without one.
    `UPDATE fin_expense_reimbursements r
       SET currency = er.currency
       FROM fin_expense_reports er
       WHERE r.expense_report_id = er.id
         AND r.club_id = er.club_id
         AND r.currency IS NULL
         AND er.currency IS NOT NULL`,
  ],
  down: [
    `ALTER TABLE fin_expense_reports
       DROP CONSTRAINT IF EXISTS fin_expense_reports_currency_check`,
    `ALTER TABLE fin_expense_reports DROP COLUMN IF EXISTS currency`,
  ],
} as const;
