export const migration = {
  id: "002_create_coach_session_plans",
  name: "Create coach_session_plans",
  up: [
    `CREATE TABLE coach_session_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      session_id uuid NOT NULL,
      objectives text,
      drills jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_session_plans_club_idx ON coach_session_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS coach_session_plans"],
} as const;
