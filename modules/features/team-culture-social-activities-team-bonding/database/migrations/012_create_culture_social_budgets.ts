export const migration = {
  id: "012_create_culture_social_budgets",
  name: "Create culture_social_budgets",
  up: [
    `CREATE TABLE culture_social_budgets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      season text NOT NULL,
      amount numeric(14,2) NOT NULL,
      currency text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_social_budgets_club_idx ON culture_social_budgets (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_social_budgets"],
} as const;
