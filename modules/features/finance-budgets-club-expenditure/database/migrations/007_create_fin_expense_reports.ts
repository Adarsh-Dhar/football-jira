export const migration = {
  id: "007_create_fin_expense_reports",
  name: "Create fin_expense_reports",
  up: [
    `CREATE TABLE fin_expense_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      submitter_id uuid NOT NULL,
      title text NOT NULL,
      total numeric(14,2),
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'reimbursed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_expense_reports_club_idx ON fin_expense_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fin_expense_reports"],
} as const;
