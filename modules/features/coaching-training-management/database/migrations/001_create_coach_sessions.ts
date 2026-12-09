export const migration = {
  id: "001_create_coach_sessions",
  name: "Create coach_sessions",
  up: [
    `CREATE TABLE coach_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      session_date date NOT NULL,
      start_time time,
      location text,
      focus text,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_sessions_club_idx ON coach_sessions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS coach_sessions"],
} as const;
