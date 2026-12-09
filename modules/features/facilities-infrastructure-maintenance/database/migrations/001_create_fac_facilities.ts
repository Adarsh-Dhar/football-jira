export const migration = {
  id: "001_create_fac_facilities",
  name: "Create fac_facilities",
  up: [
    `CREATE TABLE fac_facilities (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      facility_type text NOT NULL,
      location text,
      status text NOT NULL DEFAULT 'operational' CHECK (status IN ('operational', 'limited', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_facilities_club_idx ON fac_facilities (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_facilities"],
} as const;
