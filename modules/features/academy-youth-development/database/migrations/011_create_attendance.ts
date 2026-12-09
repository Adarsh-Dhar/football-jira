export const migration = {
  id: "011_create_attendance",
  name: "Create session_participants and attendance_records",
  up: [
    `CREATE TABLE session_participants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      session_id uuid NOT NULL
        REFERENCES training_sessions (id) ON DELETE CASCADE,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      invited_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT session_participants_unique
        UNIQUE (session_id, player_id)
    )`,
    `CREATE INDEX session_participants_session_idx
      ON session_participants (session_id)`,
    `CREATE INDEX session_participants_player_idx
      ON session_participants (player_id)`,

    `CREATE TABLE attendance_records (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      session_id uuid NOT NULL
        REFERENCES training_sessions (id) ON DELETE CASCADE,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      status text NOT NULL,
      notes text,
      recorded_by uuid NOT NULL,
      recorded_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT attendance_records_unique
        UNIQUE (session_id, player_id),
      CONSTRAINT attendance_records_status_check
        CHECK (status IN ('present', 'absent', 'late', 'excused'))
    )`,
    `CREATE INDEX attendance_records_session_idx
      ON attendance_records (session_id)`,
    `CREATE INDEX attendance_records_player_idx
      ON attendance_records (player_id, recorded_at)`,
    `CREATE INDEX attendance_records_club_idx
      ON attendance_records (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS attendance_records",
    "DROP TABLE IF EXISTS session_participants",
  ],
} as const;
