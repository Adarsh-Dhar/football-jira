export const migration = {
  id: "006_create_season_reviews",
  name: "Create season_reviews",
  up: [
    `CREATE TABLE season_reviews (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      season_id uuid,
      review_type text,
      findings text,
      status text NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX season_reviews_club_idx ON season_reviews (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS season_reviews"],
} as const;
