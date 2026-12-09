export const migration = {
  id: "009_create_perf_recovery_activities",
  name: "Create perf_recovery_activities",
  up: [
    `CREATE TABLE perf_recovery_activities (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      activity text NOT NULL,
      scheduled_at timestamptz,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'done', 'skipped')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_recovery_activities_club_idx ON perf_recovery_activities (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS perf_recovery_activities"],
} as const;
