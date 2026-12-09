export const migration = {
  id: "007_create_fixt_match_reports",
  name: "Create fixt_match_reports",
  up: [
    `CREATE TABLE fixt_match_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      summary text,
      score text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'final')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fixt_match_reports_club_idx ON fixt_match_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_match_reports"],
} as const;
