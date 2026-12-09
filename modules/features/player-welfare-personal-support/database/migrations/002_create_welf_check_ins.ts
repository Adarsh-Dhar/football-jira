export const migration = {
  id: "002_create_welf_check_ins",
  name: "Create welf_check_ins",
  up: [
    `CREATE TABLE welf_check_ins (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      scheduled_at timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'missed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_check_ins_club_idx ON welf_check_ins (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_check_ins"],
} as const;
