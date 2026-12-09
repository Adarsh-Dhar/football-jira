export const migration = {
  id: "002_create_media_press_conferences",
  name: "Create media_press_conferences",
  up: [
    `CREATE TABLE media_press_conferences (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      fixture_id uuid,
      starts_at timestamptz,
      spokesperson_id uuid,
      status text NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'held', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX media_press_conferences_club_idx ON media_press_conferences (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS media_press_conferences"],
} as const;
