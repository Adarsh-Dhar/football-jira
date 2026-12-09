export const migration = {
  id: "008_create_welf_language_support",
  name: "Create welf_language_support",
  up: [
    `CREATE TABLE welf_language_support (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      language text NOT NULL,
      provider text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_language_support_club_idx ON welf_language_support (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_language_support"],
} as const;
