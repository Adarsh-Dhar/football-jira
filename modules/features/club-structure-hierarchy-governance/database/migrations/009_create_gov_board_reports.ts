export const migration = {
  id: "009_create_gov_board_reports",
  name: "Create gov_board_reports",
  up: [
    `CREATE TABLE gov_board_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      period_start date,
      period_end date,
      content_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'final')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_board_reports_club_idx ON gov_board_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS gov_board_reports"],
} as const;
