export const migration = {
  id: "006_create_cmd_reports",
  name: "Create cmd_reports",
  up: [
    `CREATE TABLE cmd_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      report_type text NOT NULL,
      period_start date,
      period_end date,
      parameters jsonb,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'generated', 'failed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cmd_reports_club_idx ON cmd_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cmd_reports"],
} as const;
