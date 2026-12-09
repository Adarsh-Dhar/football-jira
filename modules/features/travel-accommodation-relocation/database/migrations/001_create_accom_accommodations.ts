export const migration = {
  id: "001_create_accom_accommodations",
  name: "Create accom_accommodations",
  up: [
    `CREATE TABLE accom_accommodations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      accommodation_type text NOT NULL,
      address text,
      city text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_accommodations_club_idx ON accom_accommodations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS accom_accommodations"],
} as const;
