export const migration = {
  id: "005_create_recruit_meetings",
  name: "Create recruit_meetings",
  up: [
    `CREATE TABLE recruit_meetings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      starts_at timestamptz,
      minutes text,
      status text NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'held', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_meetings_club_idx ON recruit_meetings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_meetings"],
} as const;
