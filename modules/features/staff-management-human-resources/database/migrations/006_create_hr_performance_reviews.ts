export const migration = {
  id: "006_create_hr_performance_reviews",
  name: "Create hr_performance_reviews",
  up: [
    `CREATE TABLE hr_performance_reviews (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      review_on date,
      summary_ref text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'held')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_performance_reviews_club_idx ON hr_performance_reviews (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_performance_reviews"],
} as const;
