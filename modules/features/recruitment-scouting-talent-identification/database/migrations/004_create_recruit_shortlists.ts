export const migration = {
  id: "004_create_recruit_shortlists",
  name: "Create recruit_shortlists",
  up: [
    `CREATE TABLE recruit_shortlists (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      position text,
      requirements text,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_shortlists_club_idx ON recruit_shortlists (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_shortlists"],
} as const;
