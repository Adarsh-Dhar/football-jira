export const migration = {
  id: "023_create_safeguarding_cases",
  name: "Create safeguarding_cases",
  up: [
    `CREATE TABLE safeguarding_cases (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      case_reference text NOT NULL,
      player_id uuid REFERENCES academy_players (id) ON DELETE SET NULL,
      reporter_id uuid,
      category text NOT NULL,
      severity text NOT NULL,
      status text NOT NULL DEFAULT 'open',
      summary text,
      restricted_details text,
      assigned_to uuid,
      opened_at timestamptz NOT NULL DEFAULT now(),
      closed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT safeguarding_cases_reference_unique
        UNIQUE (club_id, case_reference),
      CONSTRAINT safeguarding_cases_status_check
        CHECK (status IN (
          'open', 'under_investigation', 'referred',
          'closed', 'archived'
        )),
      CONSTRAINT safeguarding_cases_severity_check
        CHECK (severity IN ('low', 'medium', 'high', 'critical'))
    )`,
    `CREATE INDEX safeguarding_cases_club_status_idx
      ON safeguarding_cases (club_id, status)`,
    `CREATE INDEX safeguarding_cases_player_idx
      ON safeguarding_cases (player_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS safeguarding_cases",
  ],
} as const;
