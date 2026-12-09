export const migration = {
  id: "009_create_disc_reports",
  name: "Create disc_reports",
  up: [
    `CREATE TABLE disc_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      period_start date,
      period_end date,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'generated')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_reports_club_idx ON disc_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS disc_reports"],
} as const;
