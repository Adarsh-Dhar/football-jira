export const migration = {
  id: "001_create_tact_game_plans",
  name: "Create tact_game_plans",
  up: [
    `CREATE TABLE tact_game_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid,
      title text NOT NULL,
      formation text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_game_plans_club_idx ON tact_game_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS tact_game_plans"],
} as const;
