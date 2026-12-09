export const migration = {
  id: "002_create_rel_feedback_sessions",
  name: "Create rel_feedback_sessions",
  up: [
    `CREATE TABLE rel_feedback_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      held_on date,
      summary_ref text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'held')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_feedback_sessions_club_idx ON rel_feedback_sessions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_feedback_sessions"],
} as const;
