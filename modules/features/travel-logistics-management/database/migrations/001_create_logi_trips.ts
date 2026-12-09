export const migration = {
  id: "001_create_logi_trips",
  name: "Create logi_trips",
  up: [
    `CREATE TABLE logi_trips (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      trip_type text NOT NULL,
      departs_at timestamptz NOT NULL,
      returns_at timestamptz,
      destination text,
      status text NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'confirmed', 'in_progress', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_trips_club_idx ON logi_trips (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_trips"],
} as const;
