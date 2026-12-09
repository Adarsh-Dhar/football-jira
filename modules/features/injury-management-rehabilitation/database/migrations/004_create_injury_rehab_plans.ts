export const migration = {
  id: "004_create_injury_rehab_plans",
  name: "Create injury_rehab_plans",
  up: [
    `CREATE TABLE injury_rehab_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      injury_id uuid NOT NULL,
      title text NOT NULL,
      owner_id uuid,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_rehab_plans_club_idx ON injury_rehab_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_rehab_plans"],
} as const;
