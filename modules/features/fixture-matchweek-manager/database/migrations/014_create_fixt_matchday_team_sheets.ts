export const migration = {
  id: "014_create_fixt_matchday_team_sheets",
  name: "Create fixt_matchday_team_sheets",
  up: [
    `CREATE TABLE fixt_matchday_team_sheets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      formation text,
      starter_count integer,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'locked')),
      submitted_by uuid,
      submitted_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, fixture_id)
    )`,
    `CREATE INDEX fixt_matchday_team_sheets_club_idx
       ON fixt_matchday_team_sheets (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_matchday_team_sheets"],
} as const;
