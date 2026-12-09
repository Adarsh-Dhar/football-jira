export const migration = {
  id: "006_create_welf_family_support",
  name: "Create welf_family_support",
  up: [
    `CREATE TABLE welf_family_support (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      support_type text NOT NULL,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'in_progress', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_family_support_club_idx ON welf_family_support (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_family_support"],
} as const;
