export const migration = {
  id: "007_create_hr_feedback",
  name: "Create hr_feedback",
  up: [
    `CREATE TABLE hr_feedback (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid,
      summary text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_feedback_club_idx ON hr_feedback (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS hr_feedback"],
} as const;
