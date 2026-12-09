export const migration = {
  id: "008_create_nutr_feedback",
  name: "Create nutr_feedback",
  up: [
    `CREATE TABLE nutr_feedback (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      meal_plan_id uuid,
      rating integer,
      comments text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_feedback_club_idx ON nutr_feedback (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_feedback"],
} as const;
