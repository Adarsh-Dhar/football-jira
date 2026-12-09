export const migration = {
  id: "008_create_coach_qualifications",
  name: "Create coach_qualifications",
  up: [
    `CREATE TABLE coach_qualifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      coach_id uuid NOT NULL
        REFERENCES academy_coaches (id) ON DELETE CASCADE,
      qualification text NOT NULL,
      level text,
      issuing_body text,
      certificate_reference text,
      issued_at date,
      expires_at date,
      verified boolean NOT NULL DEFAULT false,
      verified_by uuid,
      verified_at timestamptz,
      document_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_qualifications_coach_idx
      ON coach_qualifications (coach_id)`,
    `CREATE INDEX coach_qualifications_club_idx
      ON coach_qualifications (club_id)`,
    `CREATE TABLE coach_team_assignments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      coach_id uuid NOT NULL
        REFERENCES academy_coaches (id) ON DELETE CASCADE,
      team_id uuid NOT NULL
        REFERENCES academy_teams (id) ON DELETE CASCADE,
      role text NOT NULL DEFAULT 'head_coach',
      started_at date NOT NULL,
      ended_at date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT coach_team_assignments_unique
        UNIQUE (coach_id, team_id, started_at)
    )`,
    `CREATE INDEX coach_team_assignments_team_idx
      ON coach_team_assignments (team_id) WHERE ended_at IS NULL`,
  ],
  down: [
    "DROP TABLE IF EXISTS coach_team_assignments",
    "DROP TABLE IF EXISTS coach_qualifications",
  ],
} as const;
