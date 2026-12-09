export const migration = {
  id: "010_create_perf_match_summaries",
  name: "Create perf_match_summaries",
  up: [
    `CREATE TABLE perf_match_summaries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      player_id uuid NOT NULL,
      summary_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_match_summaries_club_idx ON perf_match_summaries (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS perf_match_summaries"],
} as const;
