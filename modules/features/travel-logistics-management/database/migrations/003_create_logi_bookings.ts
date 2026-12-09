export const migration = {
  id: "003_create_logi_bookings",
  name: "Create logi_bookings",
  up: [
    `CREATE TABLE logi_bookings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      booking_type text NOT NULL,
      provider text,
      reference text,
      starts_at timestamptz,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_bookings_club_idx ON logi_bookings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_bookings"],
} as const;
