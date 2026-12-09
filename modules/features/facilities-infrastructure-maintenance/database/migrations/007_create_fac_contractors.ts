export const migration = {
  id: "007_create_fac_contractors",
  name: "Create fac_contractors",
  up: [
    `CREATE TABLE fac_contractors (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      trade text,
      contact_name text,
      contact_email text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_contractors_club_idx ON fac_contractors (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_contractors"],
} as const;
