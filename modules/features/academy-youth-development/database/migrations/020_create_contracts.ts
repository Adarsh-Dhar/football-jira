export const migration = {
  id: "020_create_contracts",
  name: "Create contracts",
  up: [
    `CREATE TABLE contracts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      guardian_id uuid REFERENCES guardians (id) ON DELETE SET NULL,
      registration_id uuid REFERENCES registrations (id) ON DELETE SET NULL,
      contract_type text NOT NULL,
      title text NOT NULL,
      status text NOT NULL DEFAULT 'draft',
      document_id uuid,
      signature_provider text,
      signature_envelope_id text,
      signed_at timestamptz,
      start_date date,
      end_date date,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT contracts_status_check
        CHECK (status IN (
          'draft', 'pending_approval', 'pending_signature',
          'signed', 'active', 'expired', 'terminated', 'voided'
        ))
    )`,
    `CREATE INDEX contracts_player_idx
      ON contracts (player_id, status)`,
    `CREATE INDEX contracts_club_idx
      ON contracts (club_id, status)`,
    `CREATE INDEX contracts_envelope_idx
      ON contracts (signature_envelope_id)
      WHERE signature_envelope_id IS NOT NULL`,
  ],
  down: [
    "DROP TABLE IF EXISTS contracts",
  ],
} as const;
