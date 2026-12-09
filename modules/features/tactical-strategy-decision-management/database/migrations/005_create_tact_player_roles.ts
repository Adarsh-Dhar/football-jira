export const migration = {
  id: "005_create_tact_player_roles",
  name: "Create tact_player_roles",
  up: [
    `CREATE TABLE tact_player_roles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      game_plan_id uuid NOT NULL,
      player_id uuid NOT NULL,
      role text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_player_roles_club_idx ON tact_player_roles (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS tact_player_roles"],
} as const;
