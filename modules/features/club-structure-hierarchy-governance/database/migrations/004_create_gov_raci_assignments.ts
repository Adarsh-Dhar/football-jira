export const migration = {
  id: "004_create_gov_raci_assignments",
  name: "Create gov_raci_assignments",
  up: [
    `CREATE TABLE gov_raci_assignments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      subject text NOT NULL,
      role_id uuid NOT NULL,
      raci_type text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_raci_assignments_club_idx ON gov_raci_assignments (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS gov_raci_assignments"],
} as const;
