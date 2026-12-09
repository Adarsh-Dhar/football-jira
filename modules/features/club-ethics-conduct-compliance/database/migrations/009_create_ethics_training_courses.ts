export const migration = {
  id: "009_create_ethics_training_courses",
  name: "Create ethics_training_courses",
  up: [
    `CREATE TABLE ethics_training_courses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      audience text,
      due_on date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_training_courses_club_idx ON ethics_training_courses (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_training_courses"],
} as const;
