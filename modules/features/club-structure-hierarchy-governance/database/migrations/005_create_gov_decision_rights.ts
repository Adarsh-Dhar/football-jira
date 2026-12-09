export const migration = {
  id: "005_create_gov_decision_rights",
  name: "Create gov_decision_rights",
  up: [
    `CREATE TABLE gov_decision_rights (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      decision_type text NOT NULL,
      role_id uuid NOT NULL,
      approval_level integer,
      limit_amount numeric(14,2),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_decision_rights_club_idx ON gov_decision_rights (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS gov_decision_rights"],
} as const;
