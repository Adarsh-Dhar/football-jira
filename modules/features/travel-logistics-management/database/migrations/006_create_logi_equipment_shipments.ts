export const migration = {
  id: "006_create_logi_equipment_shipments",
  name: "Create logi_equipment_shipments",
  up: [
    `CREATE TABLE logi_equipment_shipments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      description text NOT NULL,
      status text NOT NULL DEFAULT 'packed' CHECK (status IN ('packed', 'in_transit', 'delivered')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_equipment_shipments_club_idx ON logi_equipment_shipments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_equipment_shipments"],
} as const;
