export const migration = {
  id: "004_create_nutr_catering_orders",
  name: "Create nutr_catering_orders",
  up: [
    `CREATE TABLE nutr_catering_orders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      supplier_id uuid,
      event_ref text,
      order_date date,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'delivered')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_catering_orders_club_idx ON nutr_catering_orders (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_catering_orders"],
} as const;
