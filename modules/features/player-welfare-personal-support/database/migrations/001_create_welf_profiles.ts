export const migration = {
  id: "001_create_welf_profiles",
  name: "Create welf_profiles",
  up: [
    `CREATE TABLE welf_profiles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      support_summary text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_profiles_club_idx ON welf_profiles (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_profiles"],
} as const;
