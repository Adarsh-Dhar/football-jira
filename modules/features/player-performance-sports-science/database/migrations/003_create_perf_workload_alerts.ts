export const migration = {
  id: "003_create_perf_workload_alerts",
  name: "Create perf_workload_alerts",
  up: [
    `CREATE TABLE perf_workload_alerts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      alert_type text NOT NULL,
      raised_at timestamptz,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_workload_alerts_club_idx ON perf_workload_alerts (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS perf_workload_alerts"],
} as const;
