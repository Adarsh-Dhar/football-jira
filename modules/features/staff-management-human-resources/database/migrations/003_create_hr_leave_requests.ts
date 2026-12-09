export const migration = {
  id: "003_create_hr_leave_requests",
  name: "Create hr_leave_requests",
  up: [
    `CREATE TABLE hr_leave_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      starts_on date NOT NULL,
      ends_on date NOT NULL,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_leave_requests_club_idx ON hr_leave_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_leave_requests"],
} as const;
