export const migration = {
  id: "006_create_perf_programmes",
  name: "Create perf_programmes",
  up: [
    `CREATE TABLE perf_programmes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid,
      title text NOT NULL,
      start_on date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_programmes_club_idx ON perf_programmes (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS perf_programmes"],
} as const;
