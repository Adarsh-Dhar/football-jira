export const migration = {
  id: "014_create_development_reviews",
  name: "Create development_reviews",
  up: [
    `CREATE TABLE development_reviews (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      plan_id uuid NOT NULL
        REFERENCES development_plans (id) ON DELETE CASCADE,
      reviewer_id uuid NOT NULL,
      review_date date NOT NULL,
      summary text NOT NULL,
      strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
      areas_for_development jsonb NOT NULL DEFAULT '[]'::jsonb,
      next_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX development_reviews_plan_idx
      ON development_reviews (plan_id, review_date DESC)`,
    `CREATE INDEX development_reviews_club_idx
      ON development_reviews (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS development_reviews",
  ],
} as const;
