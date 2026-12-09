export const migration = {
  id: "003_create_player_guardians",
  name: "Create player_guardians",
  up: [
    `CREATE TABLE player_guardians (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      guardian_id uuid NOT NULL
        REFERENCES guardians (id) ON DELETE CASCADE,
      relationship text NOT NULL,
      is_primary boolean NOT NULL DEFAULT false,
      can_collect boolean NOT NULL DEFAULT false,
      can_consent boolean NOT NULL DEFAULT false,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT player_guardians_unique
        UNIQUE (player_id, guardian_id, relationship),
      CONSTRAINT player_guardians_relationship_check
        CHECK (relationship IN (
          'parent', 'legal_guardian', 'grandparent',
          'sibling', 'other'
        ))
    )`,
    `CREATE INDEX player_guardians_player_idx
      ON player_guardians (player_id) WHERE active`,
    `CREATE INDEX player_guardians_guardian_idx
      ON player_guardians (guardian_id) WHERE active`,
    `CREATE INDEX player_guardians_club_idx
      ON player_guardians (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS player_guardians",
  ],
} as const;
