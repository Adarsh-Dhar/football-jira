export const migration = {
  id: "001_create_gov_organisation_units",
  name: "Create gov_organisation_units",
  up: [
    `CREATE TABLE gov_organisation_units (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      unit_type text NOT NULL,
      parent_id uuid,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_organisation_units_club_idx ON gov_organisation_units (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS gov_organisation_units"],
} as const;
