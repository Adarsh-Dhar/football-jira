export const migration = {
  id: "006_create_nutr_stock_items",
  name: "Create nutr_stock_items",
  up: [
    `CREATE TABLE nutr_stock_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      quantity integer,
      unit text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_stock_items_club_idx ON nutr_stock_items (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_stock_items"],
} as const;
