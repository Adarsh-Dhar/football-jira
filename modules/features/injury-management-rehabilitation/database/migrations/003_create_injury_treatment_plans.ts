export const migration = {
  id: "003_create_injury_treatment_plans",
  name: "Create injury_treatment_plans",
  up: [
    `CREATE TABLE injury_treatment_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      injury_id uuid NOT NULL,
      plan_ref text,
      owner_id uuid,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_treatment_plans_club_idx ON injury_treatment_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_treatment_plans"],
} as const;
