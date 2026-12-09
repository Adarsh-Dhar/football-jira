export const migration = {
  id: "011_create_injury_staff_assignments",
  name: "Create injury_staff_assignments",
  up: [
    `CREATE TABLE injury_staff_assignments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      injury_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      responsibility text,
      status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_staff_assignments_club_idx ON injury_staff_assignments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_staff_assignments"],
} as const;
