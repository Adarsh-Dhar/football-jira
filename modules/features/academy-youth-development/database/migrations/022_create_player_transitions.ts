export const migration = {
  id: "022_create_player_transitions",
  name: "Create player_transitions",
  up: [
    `CREATE TABLE player_transitions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      pathway_id uuid REFERENCES pathways (id) ON DELETE SET NULL,
      from_stage text NOT NULL,
      to_stage text NOT NULL,
      status text NOT NULL DEFAULT 'proposed',
      rationale text,
      recommended_by uuid,
      approved_by uuid,
      approved_at timestamptz,
      effective_date date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT player_transitions_status_check
        CHECK (status IN (
          'proposed', 'approved', 'rejected', 'completed', 'cancelled'
        ))
    )`,
    `CREATE INDEX player_transitions_player_idx
      ON player_transitions (player_id, created_at DESC)`,
    `CREATE INDEX player_transitions_club_status_idx
      ON player_transitions (club_id, status)`,
  ],
  down: [
    "DROP TABLE IF EXISTS player_transitions",
  ],
} as const;
