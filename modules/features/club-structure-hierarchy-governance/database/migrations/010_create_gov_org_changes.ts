export const migration = {
  id: "010_create_gov_org_changes",
  name: "Create gov_org_changes",
  up: [
    `CREATE TABLE gov_org_changes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      change_type text NOT NULL,
      description text,
      effective_on date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_org_changes_club_idx ON gov_org_changes (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS gov_org_changes"],
} as const;
