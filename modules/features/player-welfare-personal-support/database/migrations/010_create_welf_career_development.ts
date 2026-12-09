export const migration = {
  id: "010_create_welf_career_development",
  name: "Create welf_career_development",
  up: [
    `CREATE TABLE welf_career_development (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      plan_ref text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_career_development_club_idx ON welf_career_development (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_career_development"],
} as const;
