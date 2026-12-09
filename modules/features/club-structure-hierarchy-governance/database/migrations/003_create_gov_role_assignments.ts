export const migration = {
  id: "003_create_gov_role_assignments",
  name: "Create gov_role_assignments",
  up: [
    `CREATE TABLE gov_role_assignments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      role_id uuid NOT NULL,
      person_id uuid NOT NULL,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_role_assignments_club_idx ON gov_role_assignments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS gov_role_assignments"],
} as const;
