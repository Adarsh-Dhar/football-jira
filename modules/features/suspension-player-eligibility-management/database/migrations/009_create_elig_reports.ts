export const migration = {
  id: "009_create_elig_reports",
  name: "Create elig_reports",
  up: [
    `CREATE TABLE elig_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      fixture_id uuid,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'generated')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_reports_club_idx ON elig_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS elig_reports"],
} as const;
