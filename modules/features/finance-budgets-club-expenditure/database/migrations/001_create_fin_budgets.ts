export const migration = {
  id: "001_create_fin_budgets",
  name: "Create fin_budgets",
  up: [
    `CREATE TABLE fin_budgets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      department_id uuid,
      name text NOT NULL,
      fiscal_year text NOT NULL,
      amount numeric(14,2) NOT NULL,
      currency text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_budgets_club_idx ON fin_budgets (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fin_budgets"],
} as const;
