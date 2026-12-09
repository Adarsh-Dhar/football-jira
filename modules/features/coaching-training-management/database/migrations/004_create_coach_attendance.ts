export const migration = {
  id: "004_create_coach_attendance",
  name: "Create coach_attendance",
  up: [
    `CREATE TABLE coach_attendance (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      session_id uuid NOT NULL,
      player_id uuid NOT NULL,
      note text,
      status text NOT NULL DEFAULT 'expected' CHECK (status IN ('expected', 'present', 'absent', 'late', 'excused')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_attendance_club_idx ON coach_attendance (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS coach_attendance"],
} as const;
