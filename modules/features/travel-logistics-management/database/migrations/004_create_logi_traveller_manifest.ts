export const migration = {
  id: "004_create_logi_traveller_manifest",
  name: "Create logi_traveller_manifest",
  up: [
    `CREATE TABLE logi_traveller_manifest (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      person_id uuid NOT NULL,
      person_type text,
      status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_traveller_manifest_club_idx ON logi_traveller_manifest (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_traveller_manifest"],
} as const;
