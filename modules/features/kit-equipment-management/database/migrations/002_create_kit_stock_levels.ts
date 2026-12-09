export const migration = {
  id: "002_create_kit_stock_levels",
  name: "Create kit_stock_levels",
  up: [
    `CREATE TABLE kit_stock_levels (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      item_id uuid NOT NULL,
      location text,
      quantity integer NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_stock_levels_club_idx ON kit_stock_levels (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS kit_stock_levels"],
} as const;
