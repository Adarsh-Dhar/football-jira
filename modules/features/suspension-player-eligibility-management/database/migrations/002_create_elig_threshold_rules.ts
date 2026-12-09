export const migration = {
  id: "002_create_elig_threshold_rules",
  name: "Create elig_threshold_rules",
  up: [
    `CREATE TABLE elig_threshold_rules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      competition text NOT NULL,
      rule_version text NOT NULL,
      yellow_threshold integer,
      ban_matches integer,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'superseded')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_threshold_rules_club_idx ON elig_threshold_rules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS elig_threshold_rules"],
} as const;
