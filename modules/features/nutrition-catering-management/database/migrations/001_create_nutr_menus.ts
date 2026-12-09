export const migration = {
  id: "001_create_nutr_menus",
  name: "Create nutr_menus",
  up: [
    `CREATE TABLE nutr_menus (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      meal_type text,
      items jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_menus_club_idx ON nutr_menus (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_menus"],
} as const;
