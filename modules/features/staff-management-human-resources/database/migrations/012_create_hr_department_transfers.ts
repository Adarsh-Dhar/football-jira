export const migration = {
  id: "012_create_hr_department_transfers",
  name: "Create hr_department_transfers",
  up: [
    `CREATE TABLE hr_department_transfers (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      from_department_id uuid,
      to_department_id uuid NOT NULL,
      effective_on date,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_department_transfers_club_idx ON hr_department_transfers (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_department_transfers"],
} as const;
