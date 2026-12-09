export const migration = {
  id: "004_create_guardian_consents",
  name: "Create guardian_consents",
  up: [
    `CREATE TABLE guardian_consents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      guardian_id uuid NOT NULL
        REFERENCES guardians (id) ON DELETE CASCADE,
      consent_type text NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      granted_at timestamptz,
      expires_at timestamptz,
      withdrawn_at timestamptz,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT guardian_consents_status_check
        CHECK (status IN (
          'pending', 'granted', 'withdrawn', 'expired', 'rejected'
        ))
    )`,
    `CREATE INDEX guardian_consents_player_idx
      ON guardian_consents (player_id, consent_type, status)`,
    `CREATE INDEX guardian_consents_club_idx
      ON guardian_consents (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS guardian_consents",
  ],
} as const;
