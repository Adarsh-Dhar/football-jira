export const migration = {
  id: "002_create_comp_match_officials",
  name: "Create comp_match_officials",
  up: [
    `CREATE TABLE comp_match_officials (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      official_name text NOT NULL,
      role text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_match_officials_club_idx ON comp_match_officials (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS comp_match_officials"],
} as const;
