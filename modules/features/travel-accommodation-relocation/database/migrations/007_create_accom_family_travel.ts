export const migration = {
  id: "007_create_accom_family_travel",
  name: "Create accom_family_travel",
  up: [
    `CREATE TABLE accom_family_travel (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      person_id uuid NOT NULL,
      family_member_name text NOT NULL,
      trip_id uuid,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_family_travel_club_idx ON accom_family_travel (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS accom_family_travel"],
} as const;
