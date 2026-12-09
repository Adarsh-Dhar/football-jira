export const migration = {
  id: "005_create_comp_competition_rules",
  name: "Create comp_competition_rules",
  up: [
    `CREATE TABLE comp_competition_rules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      competition text NOT NULL,
      rule_key text NOT NULL,
      version text NOT NULL,
      rule_data jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'superseded')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_competition_rules_club_idx ON comp_competition_rules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_competition_rules"],
} as const;
