export const migration = {
  id: "001_create_kit_items",
  name: "Create kit_items",
  up: [
    `CREATE TABLE kit_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      category text NOT NULL,
      sku text,
      size text,
      status text NOT NULL DEFAULT 'in_stock' CHECK (status IN ('in_stock', 'issued', 'repair', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_items_club_idx ON kit_items (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS kit_items"],
} as const;
