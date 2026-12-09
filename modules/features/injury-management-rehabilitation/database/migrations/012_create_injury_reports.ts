export const migration = {
  id: "012_create_injury_reports",
  name: "Create injury_reports",
  up: [
    `CREATE TABLE injury_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      period_start date,
      period_end date,
      parameters jsonb,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'generated')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_reports_club_idx ON injury_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_reports"],
} as const;
