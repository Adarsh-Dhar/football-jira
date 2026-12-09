export const migration = {
  id: "031_extend_players_guardians_consents",
  name: "Extend players, guardians and consents for service layer",
  up: [
    // The API schema already accepts 'trial' as a player status;
    // align the database constraint with it.
    `ALTER TABLE academy_players
       DROP CONSTRAINT academy_players_status_check`,
    `ALTER TABLE academy_players
       ADD CONSTRAINT academy_players_status_check
       CHECK (status IN (
         'trial', 'active', 'inactive',
         'withdrawn', 'graduated'
       ))`,

    // Align the relationship vocabulary with the API schema
    // (adds 'carer', keeps 'grandparent'/'sibling').
    `ALTER TABLE player_guardians
       DROP CONSTRAINT player_guardians_relationship_check`,
    `ALTER TABLE player_guardians
       ADD CONSTRAINT player_guardians_relationship_check
       CHECK (relationship IN (
         'parent', 'legal_guardian', 'grandparent',
         'sibling', 'carer', 'other'
       ))`,

    // Contact preferences captured when a guardian is linked
    // to a player (e.g. photo consent scope, emergency contact).
    `ALTER TABLE player_guardians
       ADD COLUMN contact_permissions jsonb
       NOT NULL DEFAULT '[]'::jsonb`,

    // Consent records carry an explicit purpose, schema version
    // and expiry so validity can be checked without parsing
    // the metadata blob.
    `ALTER TABLE guardian_consents
       ADD COLUMN purpose text`,
    `ALTER TABLE guardian_consents
       ADD COLUMN version text`,
    `ALTER TABLE guardian_consents
       ADD COLUMN valid_until timestamptz`,
    `CREATE INDEX guardian_consents_validity_idx
       ON guardian_consents (club_id, player_id, consent_type, status)
       WHERE status = 'granted'`,

    // Append-only history of consent state changes so every
    // grant, rejection, withdrawal and expiry is auditable.
    `CREATE TABLE guardian_consent_history (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       club_id uuid NOT NULL,
       consent_id uuid NOT NULL
         REFERENCES guardian_consents (id) ON DELETE CASCADE,
       player_id uuid NOT NULL,
       guardian_id uuid NOT NULL,
       action text NOT NULL,
       actor_id uuid,
       notes text,
       metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
       created_at timestamptz NOT NULL DEFAULT now(),
       CONSTRAINT guardian_consent_history_action_check
         CHECK (action IN (
           'requested', 'approved', 'rejected',
           'withdrawn', 'expired', 'updated'
         ))
     )`,
    `CREATE INDEX guardian_consent_history_consent_idx
       ON guardian_consent_history (consent_id, created_at)`,
    `CREATE INDEX guardian_consent_history_player_idx
       ON guardian_consent_history (player_id, created_at DESC)`,
    `CREATE INDEX guardian_consent_history_club_idx
       ON guardian_consent_history (club_id, created_at DESC)`,
  ],
  down: [
    "DROP TABLE IF EXISTS guardian_consent_history",
    "DROP INDEX IF EXISTS guardian_consents_validity_idx",
    `ALTER TABLE guardian_consents
       DROP COLUMN IF EXISTS valid_until,
       DROP COLUMN IF EXISTS version,
       DROP COLUMN IF EXISTS purpose`,
    `ALTER TABLE player_guardians
       DROP COLUMN IF EXISTS contact_permissions`,
    `ALTER TABLE player_guardians
       DROP CONSTRAINT player_guardians_relationship_check`,
    `ALTER TABLE player_guardians
       ADD CONSTRAINT player_guardians_relationship_check
       CHECK (relationship IN (
         'parent', 'legal_guardian', 'grandparent',
         'sibling', 'other'
       ))`,
    `ALTER TABLE academy_players
       DROP CONSTRAINT academy_players_status_check`,
    `ALTER TABLE academy_players
       ADD CONSTRAINT academy_players_status_check
       CHECK (status IN ('active', 'inactive', 'withdrawn', 'graduated'))`,
  ],
} as const;
