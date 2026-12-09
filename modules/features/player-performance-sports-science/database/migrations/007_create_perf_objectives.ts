export const migration = {
  id: "007_create_perf_objectives",
  name: "Create perf_objectives",
  up: [
    `CREATE TABLE perf_objectives (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      title text NOT NULL,
      review_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'achieved', 'dropped')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_objectives_club_idx ON perf_objectives (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS perf_objectives"],
} as const;
