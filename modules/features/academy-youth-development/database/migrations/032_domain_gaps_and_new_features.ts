export const migration = {
  id: "032_domain_gaps_and_new_features",
  name: "Domain gap columns, safeguarding detail tables, education, scholarships, placements, fixtures",
  up: [
    // --- Training: staff assigned to a session ---
    `CREATE TABLE session_coaches (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      session_id uuid NOT NULL
        REFERENCES training_sessions (id) ON DELETE CASCADE,
      coach_id uuid NOT NULL
        REFERENCES academy_coaches (id) ON DELETE CASCADE,
      role text NOT NULL DEFAULT 'coach',
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT session_coaches_unique
        UNIQUE (session_id, coach_id)
    )`,
    `CREATE INDEX session_coaches_session_idx
      ON session_coaches (session_id)`,

    // --- Development goals: metric ---
    `ALTER TABLE development_goals
       ADD COLUMN IF NOT EXISTS metric text`,

    // --- Attendance: absence reason ---
    `ALTER TABLE attendance_records
       ADD COLUMN IF NOT EXISTS reason text`,

    // --- Trials: evaluators and richer feedback ---
    `ALTER TABLE trials
       ADD COLUMN IF NOT EXISTS evaluator_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
       ADD COLUMN IF NOT EXISTS guardian_name text,
       ADD COLUMN IF NOT EXISTS notes text`,
    `ALTER TABLE trial_feedback
       ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'coach',
       ADD COLUMN IF NOT EXISTS notes text`,
    `ALTER TABLE trial_feedback
       DROP CONSTRAINT IF EXISTS trial_feedback_source_check`,
    `ALTER TABLE trial_feedback
       ADD CONSTRAINT trial_feedback_source_check
       CHECK (source IN ('scout', 'coach'))`,

    // --- Development reviews: scheduled vs completed, feedback ---
    `ALTER TABLE development_reviews
       ADD COLUMN IF NOT EXISTS scheduled_for timestamptz,
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'completed',
       ADD COLUMN IF NOT EXISTS feedback_note text,
       ADD COLUMN IF NOT EXISTS rating integer`,
    `ALTER TABLE development_reviews
       DROP CONSTRAINT IF EXISTS development_reviews_status_check`,
    `ALTER TABLE development_reviews
       ADD CONSTRAINT development_reviews_status_check
       CHECK (status IN ('scheduled', 'completed', 'cancelled'))`,
    `ALTER TABLE development_reviews
       ADD CONSTRAINT development_reviews_rating_check
       CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5))`,

    // --- Safeguarding: case workflow detail ---
    `ALTER TABLE safeguarding_cases
       ADD COLUMN IF NOT EXISTS immediate_risk boolean NOT NULL DEFAULT false,
       ADD COLUMN IF NOT EXISTS subject_staff_id uuid,
       ADD COLUMN IF NOT EXISTS occurred_at timestamptz,
       ADD COLUMN IF NOT EXISTS notes text`,
    `ALTER TABLE safeguarding_cases
       DROP CONSTRAINT IF EXISTS safeguarding_cases_status_check`,
    `ALTER TABLE safeguarding_cases
       ADD CONSTRAINT safeguarding_cases_status_check
       CHECK (status IN (
         'open', 'assigned', 'under_investigation', 'referred',
         'resolved', 'closed', 'archived'
       ))`,
    `CREATE TABLE safeguarding_actions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      case_id uuid NOT NULL
        REFERENCES safeguarding_cases (id) ON DELETE CASCADE,
      action text NOT NULL,
      notes text,
      actor_id uuid,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX safeguarding_actions_case_idx
      ON safeguarding_actions (case_id, created_at)`,
    `CREATE TABLE safeguarding_reviews (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      case_id uuid NOT NULL
        REFERENCES safeguarding_cases (id) ON DELETE CASCADE,
      outcome text NOT NULL,
      notes text,
      reviewer_id uuid NOT NULL,
      review_date date NOT NULL DEFAULT CURRENT_DATE,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX safeguarding_reviews_case_idx
      ON safeguarding_reviews (case_id, review_date DESC)`,

    // --- Contracts / registrations: align status vocabularies ---
    `ALTER TABLE contracts
       DROP CONSTRAINT IF EXISTS contracts_status_check`,
    `ALTER TABLE contracts
       ADD CONSTRAINT contracts_status_check
       CHECK (status IN (
         'draft', 'pending_approval', 'approved', 'rejected',
         'sent_for_signature', 'signed', 'active', 'expired',
         'terminated', 'voided'
       ))`,
    `ALTER TABLE registrations
       DROP CONSTRAINT IF EXISTS registrations_status_check`,
    `ALTER TABLE registrations
       ADD CONSTRAINT registrations_status_check
       CHECK (status IN (
         'draft', 'submitted', 'under_review', 'approved',
         'rejected', 'withdrawn', 'expired'
       ))`,

    // --- Contracts: terms, workflow notes, optional player ---
    `ALTER TABLE contracts ALTER COLUMN player_id DROP NOT NULL`,
    `ALTER TABLE contracts
       ADD COLUMN IF NOT EXISTS terms text,
       ADD COLUMN IF NOT EXISTS notes text,
       ADD COLUMN IF NOT EXISTS approval_notes text,
       ADD COLUMN IF NOT EXISTS renewals integer NOT NULL DEFAULT 0`,

    // --- Registrations: competition link and free-form details ---
    `ALTER TABLE registrations
       ADD COLUMN IF NOT EXISTS competition_id text,
       ADD COLUMN IF NOT EXISTS details jsonb`,

    // --- Documents: titles, classification, verification history ---
    `ALTER TABLE documents
       ADD COLUMN IF NOT EXISTS title text,
       ADD COLUMN IF NOT EXISTS classification text NOT NULL DEFAULT 'internal'`,
    `ALTER TABLE documents
       DROP CONSTRAINT IF EXISTS documents_classification_check`,
    `ALTER TABLE documents
       ADD CONSTRAINT documents_classification_check
       CHECK (classification IN (
         'public', 'internal', 'confidential', 'restricted'
       ))`,
    `CREATE TABLE document_verifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      document_id uuid NOT NULL
        REFERENCES documents (id) ON DELETE CASCADE,
      decision text NOT NULL,
      notes text,
      actor_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT document_verifications_decision_check
        CHECK (decision IN ('verified', 'rejected'))
    )`,
    `CREATE INDEX document_verifications_doc_idx
      ON document_verifications (document_id, created_at)`,

    // --- Event participants: free-text name for non-registered attendees ---
    `ALTER TABLE event_participants
       ADD COLUMN IF NOT EXISTS display_name text`,
    `ALTER TABLE event_participants
       ALTER COLUMN participant_id DROP NOT NULL`,
    `ALTER TABLE event_participants
       DROP CONSTRAINT IF EXISTS event_participants_type_check`,
    `ALTER TABLE event_participants
       ADD CONSTRAINT event_participants_type_check
       CHECK (participant_type IN (
         'player', 'guardian', 'staff', 'guest'
       ))`,

    // --- Educational commitments ---
    `CREATE TABLE education_commitments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      institution_name text NOT NULL,
      level text,
      enrollment_status text NOT NULL DEFAULT 'enrolled',
      study_hours_per_week numeric(5,1),
      start_date date,
      end_date date,
      notes text,
      status text NOT NULL DEFAULT 'active',
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT education_commitments_status_check
        CHECK (status IN ('active', 'completed', 'withdrawn')),
      CONSTRAINT education_commitments_enrollment_check
        CHECK (enrollment_status IN (
          'enrolled', 'pending', 'suspended', 'left'
        ))
    )`,
    `CREATE INDEX education_commitments_player_idx
      ON education_commitments (player_id, status)`,
    `CREATE INDEX education_commitments_club_idx
      ON education_commitments (club_id)`,

    // --- Scholarships ---
    `CREATE TABLE scholarships (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      name text NOT NULL,
      description text,
      amount numeric(12,2),
      currency text NOT NULL DEFAULT 'GBP',
      status text NOT NULL DEFAULT 'applied',
      period_start date,
      period_end date,
      awarded_by uuid,
      awarded_at timestamptz,
      notes text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT scholarships_status_check
        CHECK (status IN (
          'applied', 'under_review', 'awarded',
          'rejected', 'renewed', 'expired', 'withdrawn'
        ))
    )`,
    `CREATE INDEX scholarships_player_idx
      ON scholarships (player_id, status)`,
    `CREATE INDEX scholarships_club_idx
      ON scholarships (club_id, status)`,

    // --- Loan / development placements ---
    `CREATE TABLE player_placements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL
        REFERENCES academy_players (id) ON DELETE CASCADE,
      placement_type text NOT NULL,
      host_organization text NOT NULL,
      host_team_name text,
      start_date date NOT NULL,
      end_date date,
      status text NOT NULL DEFAULT 'proposed',
      objective text,
      outcome text,
      approved_by uuid,
      approved_at timestamptz,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT player_placements_type_check
        CHECK (placement_type IN (
          'loan', 'development', 'trial', 'other'
        )),
      CONSTRAINT player_placements_status_check
        CHECK (status IN (
          'proposed', 'approved', 'active',
          'completed', 'terminated', 'rejected'
        ))
    )`,
    `CREATE INDEX player_placements_player_idx
      ON player_placements (player_id, status)`,
    `CREATE INDEX player_placements_club_idx
      ON player_placements (club_id, status)`,

    // --- Youth match fixtures ---
    `CREATE TABLE fixtures (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      team_id uuid REFERENCES academy_teams (id) ON DELETE SET NULL,
      competition text,
      round text,
      opponent_name text,
      opponent_team_id uuid REFERENCES academy_teams (id) ON DELETE SET NULL,
      is_home boolean NOT NULL DEFAULT true,
      scheduled_at timestamptz NOT NULL,
      venue text,
      status text NOT NULL DEFAULT 'scheduled',
      home_score integer,
      away_score integer,
      notes text,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT fixtures_status_check
        CHECK (status IN (
          'scheduled', 'postponed', 'played',
          'cancelled', 'walkover'
        )),
      CONSTRAINT fixtures_score_check
        CHECK (
          home_score IS NULL OR home_score >= 0
        )
    )`,
    `CREATE INDEX fixtures_team_time_idx
      ON fixtures (team_id, scheduled_at)
      WHERE status <> 'cancelled'`,
    `CREATE INDEX fixtures_club_time_idx
      ON fixtures (club_id, scheduled_at)`,
  ],
  down: [
    "ALTER TABLE event_participants DROP CONSTRAINT IF EXISTS event_participants_type_check",
    "ALTER TABLE event_participants ADD CONSTRAINT event_participants_type_check CHECK (participant_type IN ('player', 'guardian', 'staff'))",
    "ALTER TABLE event_participants ALTER COLUMN participant_id SET NOT NULL",
    "ALTER TABLE event_participants DROP COLUMN IF EXISTS display_name",
    "ALTER TABLE contracts ALTER COLUMN player_id SET NOT NULL",
    "ALTER TABLE contracts DROP COLUMN IF EXISTS renewals",
    "ALTER TABLE contracts DROP COLUMN IF EXISTS approval_notes",
    "ALTER TABLE contracts DROP COLUMN IF EXISTS notes",
    "ALTER TABLE contracts DROP COLUMN IF EXISTS terms",
    "ALTER TABLE registrations DROP COLUMN IF EXISTS details",
    "ALTER TABLE registrations DROP COLUMN IF EXISTS competition_id",
    "ALTER TABLE development_goals DROP COLUMN IF EXISTS metric",
    "ALTER TABLE attendance_records DROP COLUMN IF EXISTS reason",
    "DROP TABLE IF EXISTS fixtures",
    "DROP TABLE IF EXISTS player_placements",
    "DROP TABLE IF EXISTS scholarships",
    "DROP TABLE IF EXISTS education_commitments",
    "DROP TABLE IF EXISTS document_verifications",
    "ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_classification_check",
    "ALTER TABLE documents DROP COLUMN IF EXISTS title",
    "ALTER TABLE documents DROP COLUMN IF EXISTS classification",
    "DROP TABLE IF EXISTS safeguarding_reviews",
    "DROP TABLE IF EXISTS safeguarding_actions",
    "ALTER TABLE safeguarding_cases DROP CONSTRAINT IF EXISTS safeguarding_cases_status_check",
    "ALTER TABLE safeguarding_cases DROP COLUMN IF EXISTS notes",
    "ALTER TABLE safeguarding_cases DROP COLUMN IF EXISTS occurred_at",
    "ALTER TABLE safeguarding_cases DROP COLUMN IF EXISTS subject_staff_id",
    "ALTER TABLE safeguarding_cases DROP COLUMN IF EXISTS immediate_risk",
    "ALTER TABLE development_reviews DROP CONSTRAINT IF EXISTS development_reviews_rating_check",
    "ALTER TABLE development_reviews DROP CONSTRAINT IF EXISTS development_reviews_status_check",
    "ALTER TABLE development_reviews DROP COLUMN IF EXISTS rating",
    "ALTER TABLE development_reviews DROP COLUMN IF EXISTS feedback_note",
    "ALTER TABLE development_reviews DROP COLUMN IF EXISTS status",
    "ALTER TABLE development_reviews DROP COLUMN IF EXISTS scheduled_for",
    "ALTER TABLE trial_feedback DROP CONSTRAINT IF EXISTS trial_feedback_source_check",
    "ALTER TABLE trial_feedback DROP COLUMN IF EXISTS notes",
    "ALTER TABLE trial_feedback DROP COLUMN IF EXISTS source",
    "ALTER TABLE trials DROP COLUMN IF EXISTS notes",
    "ALTER TABLE trials DROP COLUMN IF EXISTS guardian_name",
    "ALTER TABLE trials DROP COLUMN IF EXISTS evaluator_ids",
    "DROP TABLE IF EXISTS session_coaches",
  ],
} as const;
