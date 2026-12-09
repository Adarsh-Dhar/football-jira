export const migration = {
  id: "001_create_recruit_scouting_assignments",
  name: "Create recruit_scouting_assignments",
  up: [
    `CREATE TABLE recruit_scouting_assignments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      scout_id uuid,
      target_id uuid,
      fixture_id uuid,
      due_on date,
      status text NOT NULL DEFAULT 'assigned'
        CHECK (status IN ('assigned', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_scouting_assignments_club_idx ON recruit_scouting_assignments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_scouting_assignments"],
} as const;
