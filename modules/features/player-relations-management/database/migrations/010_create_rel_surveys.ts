export const migration = {
  id: "010_create_rel_surveys",
  name: "Create rel_surveys",
  up: [
    `CREATE TABLE rel_surveys (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      opens_on date,
      closes_on date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_surveys_club_idx ON rel_surveys (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_surveys"],
} as const;
