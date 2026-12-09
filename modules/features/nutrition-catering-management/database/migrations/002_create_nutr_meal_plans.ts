export const migration = {
  id: "002_create_nutr_meal_plans",
  name: "Create nutr_meal_plans",
  up: [
    `CREATE TABLE nutr_meal_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      plan_date date NOT NULL,
      meal_type text NOT NULL,
      audience text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed', 'served')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_meal_plans_club_idx ON nutr_meal_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_meal_plans"],
} as const;
