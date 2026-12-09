export const migration = {
  id: "008_create_hr_grievances",
  name: "Create hr_grievances",
  up: [
    `CREATE TABLE hr_grievances (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      summary text NOT NULL,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'under_review', 'resolved', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_grievances_club_idx ON hr_grievances (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_grievances"],
} as const;
