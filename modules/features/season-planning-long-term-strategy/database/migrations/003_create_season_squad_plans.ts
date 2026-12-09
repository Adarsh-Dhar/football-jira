export const migration = {
  id: "003_create_season_squad_plans",
  name: "Create season_squad_plans",
  up: [
    `CREATE TABLE season_squad_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      season_id uuid,
      position text,
      notes text,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX season_squad_plans_club_idx ON season_squad_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS season_squad_plans"],
} as const;
