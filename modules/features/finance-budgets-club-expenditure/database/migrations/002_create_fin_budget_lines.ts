export const migration = {
  id: "002_create_fin_budget_lines",
  name: "Create fin_budget_lines",
  up: [
    `CREATE TABLE fin_budget_lines (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      budget_id uuid NOT NULL,
      category text NOT NULL,
      planned_amount numeric(14,2) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_budget_lines_club_idx ON fin_budget_lines (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS fin_budget_lines"],
} as const;
