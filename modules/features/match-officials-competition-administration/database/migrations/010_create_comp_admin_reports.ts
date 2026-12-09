export const migration = {
  id: "010_create_comp_admin_reports",
  name: "Create comp_admin_reports",
  up: [
    `CREATE TABLE comp_admin_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      period_start date,
      period_end date,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'generated')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_admin_reports_club_idx ON comp_admin_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_admin_reports"],
} as const;
