export const migration = {
  id: "007_create_rel_mentoring",
  name: "Create rel_mentoring",
  up: [
    `CREATE TABLE rel_mentoring (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      mentor_id uuid NOT NULL,
      mentee_id uuid NOT NULL,
      starts_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_mentoring_club_idx ON rel_mentoring (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_mentoring"],
} as const;
