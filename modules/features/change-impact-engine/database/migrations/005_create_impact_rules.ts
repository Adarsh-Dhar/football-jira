export const migration = {
  id: "005_create_impact_rules",
  name: "Create impact_rules",
  up: [
    `CREATE TABLE impact_rules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      trigger_event text NOT NULL,
      condition jsonb,
      actions jsonb,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX impact_rules_club_idx ON impact_rules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS impact_rules"],
} as const;
