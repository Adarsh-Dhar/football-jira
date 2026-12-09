export const migration = {
  id: "005_create_season_budget_plans",
  name: "Create season_budget_plans",
  up: [
    `CREATE TABLE season_budget_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      season_id uuid,
      department_id uuid,
      amount numeric,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX season_budget_plans_club_idx ON season_budget_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS season_budget_plans"],
} as const;
