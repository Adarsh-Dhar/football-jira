export const migration = {
  id: "019_create_registrations",
  name: "Create registrations",
  up: [
    `CREATE TABLE registrations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      season text NOT NULL,
      category text NOT NULL,
      status text NOT NULL DEFAULT 'draft',
      submitted_at timestamptz,
      approved_by uuid,
      approved_at timestamptz,
      rejection_reason text,
      fee_amount numeric(10,2),
      fee_status text NOT NULL DEFAULT 'unpaid',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT registrations_status_check
        CHECK (status IN (
          'draft', 'submitted', 'under_review', 'approved',
          'rejected', 'withdrawn'
        )),
      CONSTRAINT registrations_fee_status_check
        CHECK (fee_status IN ('unpaid', 'paid', 'waived', 'refunded')),
      CONSTRAINT registrations_unique
        UNIQUE (player_id, season, category)
    )`,
    `CREATE INDEX registrations_club_status_idx
      ON registrations (club_id, status)`,
    `CREATE INDEX registrations_player_idx
      ON registrations (player_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS registrations",
  ],
} as const;
