export const migration = {
  id: "004_create_fac_maintenance_schedules",
  name: "Create fac_maintenance_schedules",
  up: [
    `CREATE TABLE fac_maintenance_schedules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      facility_id uuid NOT NULL,
      task text NOT NULL,
      next_due_on date,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'done', 'overdue')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fac_maintenance_schedules_club_idx ON fac_maintenance_schedules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fac_maintenance_schedules"],
} as const;
