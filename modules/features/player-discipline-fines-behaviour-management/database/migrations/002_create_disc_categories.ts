export const migration = {
  id: "002_create_disc_categories",
  name: "Create disc_categories",
  up: [
    `CREATE TABLE disc_categories (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      category_group text NOT NULL,
      policy_id uuid,
      default_amount numeric(14,2),
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_categories_club_idx ON disc_categories (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS disc_categories"],
} as const;
