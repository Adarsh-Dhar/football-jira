export const migration = {
  id: "010_create_ethics_training_completions",
  name: "Create ethics_training_completions",
  up: [
    `CREATE TABLE ethics_training_completions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      course_id uuid NOT NULL,
      person_id uuid NOT NULL,
      completed_on date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_training_completions_club_idx ON ethics_training_completions (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_training_completions"],
} as const;
