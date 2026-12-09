export const migration = {
  id: "007_create_mktg_crisis_cases",
  name: "Create mktg_crisis_cases",
  up: [
    `CREATE TABLE mktg_crisis_cases (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      severity text,
      plan text,
      owner_id uuid,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'contained', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_crisis_cases_club_idx ON mktg_crisis_cases (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_crisis_cases"],
} as const;
