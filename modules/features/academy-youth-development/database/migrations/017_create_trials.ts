export const migration = {
  id: "017_create_trials",
  name: "Create trials",
  up: [
    `CREATE TABLE trials (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid REFERENCES academy_players (id) ON DELETE SET NULL,
      guardian_id uuid REFERENCES guardians (id) ON DELETE SET NULL,
      applicant_name text NOT NULL,
      applicant_email text NOT NULL,
      applicant_phone text,
      date_of_birth date NOT NULL,
      position text,
      current_club text,
      status text NOT NULL DEFAULT 'applied',
      scheduled_at timestamptz,
      outcome text,
      outcome_notes text,
      applied_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT trials_status_check
        CHECK (status IN (
          'applied', 'invited', 'attended', 'offered',
          'rejected', 'withdrawn'
        ))
    )`,
    `CREATE INDEX trials_club_status_idx
      ON trials (club_id, status)`,
    `CREATE INDEX trials_applicant_email_idx
      ON trials (lower(applicant_email))`,
    `CREATE INDEX trials_scheduled_idx
      ON trials (scheduled_at) WHERE scheduled_at IS NOT NULL`,
  ],
  down: [
    "DROP TABLE IF EXISTS trials",
  ],
} as const;
