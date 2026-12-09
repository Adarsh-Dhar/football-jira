export const migration = {
  id: "009_create_training_sessions",
  name: "Create training_sessions",
  up: [
    `CREATE TABLE training_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      team_id uuid REFERENCES academy_teams (id) ON DELETE SET NULL,
      title text NOT NULL,
      description text,
      location text,
      starts_at timestamptz NOT NULL,
      ends_at timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'scheduled',
      cancelled_at timestamptz,
      cancellation_reason text,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT training_sessions_status_check
        CHECK (status IN (
          'scheduled', 'completed', 'cancelled', 'postponed'
        )),
      CONSTRAINT training_sessions_time_check
        CHECK (ends_at > starts_at)
    )`,
    `CREATE INDEX training_sessions_team_time_idx
      ON training_sessions (team_id, starts_at)
      WHERE status <> 'cancelled'`,
    `CREATE INDEX training_sessions_club_time_idx
      ON training_sessions (club_id, starts_at)`,
  ],
  down: [
    "DROP TABLE IF EXISTS training_sessions",
  ],
} as const;
