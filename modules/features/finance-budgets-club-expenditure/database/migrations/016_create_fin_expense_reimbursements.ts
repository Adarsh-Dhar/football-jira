export const migration = {
  id: "016_create_fin_expense_reimbursements",
  name: "Create fin_expense_reimbursements payment ledger for expense reports",
  up: [
    // Mirrors fin_payments: every reimbursement is an immutable
    // ledger row so partial reimbursements and the outstanding
    // balance are derived from real transactions, not a status flag.
    `CREATE TABLE fin_expense_reimbursements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      expense_report_id uuid NOT NULL
        REFERENCES fin_expense_reports(id) ON DELETE RESTRICT,
      amount numeric(14,2) NOT NULL CHECK (amount > 0),
      currency text,
      paid_on date NOT NULL,
      method text NOT NULL,
      reference text,
      recorded_by uuid,
      status text NOT NULL DEFAULT 'recorded'
        CHECK (status IN ('recorded', 'voided')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_expense_reimbursements_club_idx
       ON fin_expense_reimbursements (club_id, expense_report_id)`,
    `CREATE INDEX fin_expense_reimbursements_report_idx
       ON fin_expense_reimbursements (expense_report_id, status)`,
  ],
  down: [
    `DROP TABLE IF EXISTS fin_expense_reimbursements`,
  ],
} as const;
