export const migration = {
  id: "002_create_fac_bookings",
  name: "Create fac_bookings",
  up: [
    `CREATE TABLE fac_bookings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      facility_id uuid NOT NULL,
      title text NOT NULL,
      starts_at timestamptz NOT NULL,
      ends_at timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_bookings_club_idx ON fac_bookings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_bookings"],
} as const;
