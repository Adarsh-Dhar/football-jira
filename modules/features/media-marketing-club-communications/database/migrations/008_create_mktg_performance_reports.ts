export const migration = {
  id: "008_create_mktg_performance_reports",
  name: "Create mktg_performance_reports",
  up: [
    `CREATE TABLE mktg_performance_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      period text,
      storage_key text,
      status text NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'ready')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_performance_reports_club_idx ON mktg_performance_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_performance_reports"],
} as const;
