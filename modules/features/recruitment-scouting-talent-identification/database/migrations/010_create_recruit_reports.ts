export const migration = {
  id: "010_create_recruit_reports",
  name: "Create recruit_reports",
  up: [
    `CREATE TABLE recruit_reports (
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
    `CREATE INDEX recruit_reports_club_idx ON recruit_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_reports"],
} as const;
