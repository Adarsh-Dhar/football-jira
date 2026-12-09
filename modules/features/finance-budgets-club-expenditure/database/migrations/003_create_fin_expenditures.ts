export const migration = {
  id: "003_create_fin_expenditures",
  name: "Create fin_expenditures",
  up: [
    `CREATE TABLE fin_expenditures (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      category text NOT NULL,
      amount numeric(14,2) NOT NULL,
      incurred_on date,
      matchweek_ref text,
      budget_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_expenditures_club_idx ON fin_expenditures (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS fin_expenditures"],
} as const;
