export const migration = {
  id: "005_create_logi_transfers",
  name: "Create logi_transfers",
  up: [
    `CREATE TABLE logi_transfers (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      pickup_at timestamptz,
      pickup_location text,
      vehicle_ref text,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_transfers_club_idx ON logi_transfers (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_transfers"],
} as const;
