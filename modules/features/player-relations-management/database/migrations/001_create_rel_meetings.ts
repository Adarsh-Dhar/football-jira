export const migration = {
  id: "001_create_rel_meetings",
  name: "Create rel_meetings",
  up: [
    `CREATE TABLE rel_meetings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      meeting_type text NOT NULL,
      scheduled_at timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'held', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_meetings_club_idx ON rel_meetings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_meetings"],
} as const;
