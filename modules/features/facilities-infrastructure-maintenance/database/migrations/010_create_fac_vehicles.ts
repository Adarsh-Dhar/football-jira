export const migration = {
  id: "010_create_fac_vehicles",
  name: "Create fac_vehicles",
  up: [
    `CREATE TABLE fac_vehicles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      registration text NOT NULL,
      vehicle_type text NOT NULL,
      next_service_on date,
      status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'maintenance')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_vehicles_club_idx ON fac_vehicles (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_vehicles"],
} as const;
