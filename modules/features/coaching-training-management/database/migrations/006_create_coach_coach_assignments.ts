export const migration = {
  id: "006_create_coach_coach_assignments",
  name: "Create coach_coach_assignments",
  up: [
    `CREATE TABLE coach_coach_assignments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      session_id uuid NOT NULL,
      coach_id uuid NOT NULL,
      role text,
      status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'confirmed', 'declined')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_coach_assignments_club_idx ON coach_coach_assignments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS coach_coach_assignments"],
} as const;
