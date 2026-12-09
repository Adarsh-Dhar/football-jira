export const migration = {
  id: "005_create_nutr_matchday_catering",
  name: "Create nutr_matchday_catering",
  up: [
    `CREATE TABLE nutr_matchday_catering (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      meal_type text NOT NULL,
      serving_time time,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'confirmed', 'served')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_matchday_catering_club_idx ON nutr_matchday_catering (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_matchday_catering"],
} as const;
