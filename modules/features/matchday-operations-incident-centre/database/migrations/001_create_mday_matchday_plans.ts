export const migration = {
  id: "001_create_mday_matchday_plans",
  name: "Create mday_matchday_plans",
  up: [
    `CREATE TABLE mday_matchday_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      fixture_id uuid,
      starts_at timestamptz,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'live', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mday_matchday_plans_club_idx ON mday_matchday_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mday_matchday_plans"],
} as const;
