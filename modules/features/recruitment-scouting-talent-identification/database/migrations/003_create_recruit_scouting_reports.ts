export const migration = {
  id: "003_create_recruit_scouting_reports",
  name: "Create recruit_scouting_reports",
  up: [
    `CREATE TABLE recruit_scouting_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      target_id uuid,
      author_id uuid,
      technical text,
      tactical text,
      summary text,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'submitted')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_scouting_reports_club_idx ON recruit_scouting_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_scouting_reports"],
} as const;
