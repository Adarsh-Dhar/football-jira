export const migration = {
  id: "007_create_welf_relocation_assistance",
  name: "Create welf_relocation_assistance",
  up: [
    `CREATE TABLE welf_relocation_assistance (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      arrival_on date,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'complete')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_relocation_assistance_club_idx ON welf_relocation_assistance (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_relocation_assistance"],
} as const;
