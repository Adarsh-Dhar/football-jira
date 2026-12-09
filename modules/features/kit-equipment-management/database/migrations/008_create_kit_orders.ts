export const migration = {
  id: "008_create_kit_orders",
  name: "Create kit_orders",
  up: [
    `CREATE TABLE kit_orders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      supplier text NOT NULL,
      description text NOT NULL,
      ordered_on date,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'ordered', 'delivered')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_orders_club_idx ON kit_orders (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS kit_orders"],
} as const;
