export const migration = {
  id: "003_create_comms_meetings",
  name: "Create comms_meetings",
  up: [
    `CREATE TABLE comms_meetings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      starts_at timestamptz,
      ends_at timestamptz,
      location text,
      minutes text,
      status text NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'held', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comms_meetings_club_idx ON comms_meetings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comms_meetings"],
} as const;
