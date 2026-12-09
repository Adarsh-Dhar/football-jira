export const migration = {
  id: "006_create_fixt_matchday_squads",
  name: "Create fixt_matchday_squads",
  up: [
    `CREATE TABLE fixt_matchday_squads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      player_id uuid NOT NULL,
      role text,
      status text NOT NULL DEFAULT 'selected' CHECK (status IN ('selected', 'bench', 'excluded')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fixt_matchday_squads_club_idx ON fixt_matchday_squads (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_matchday_squads"],
} as const;
