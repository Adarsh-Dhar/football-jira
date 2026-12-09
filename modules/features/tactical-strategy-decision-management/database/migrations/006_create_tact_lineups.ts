export const migration = {
  id: "006_create_tact_lineups",
  name: "Create tact_lineups",
  up: [
    `CREATE TABLE tact_lineups (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      game_plan_id uuid NOT NULL,
      lineup jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_lineups_club_idx ON tact_lineups (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS tact_lineups"],
} as const;
