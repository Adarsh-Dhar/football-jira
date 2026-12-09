export const migration = {
  id: "008_create_perf_review_meetings",
  name: "Create perf_review_meetings",
  up: [
    `CREATE TABLE perf_review_meetings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid,
      meeting_on date NOT NULL,
      summary text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'held')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_review_meetings_club_idx ON perf_review_meetings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS perf_review_meetings"],
} as const;
