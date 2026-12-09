export const migration = {
  id: "009_create_culture_feedback",
  name: "Create culture_feedback",
  up: [
    `CREATE TABLE culture_feedback (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      rating integer,
      comments text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_feedback_club_idx ON culture_feedback (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_feedback"],
} as const;
