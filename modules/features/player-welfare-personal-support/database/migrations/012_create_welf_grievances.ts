export const migration = {
  id: "012_create_welf_grievances",
  name: "Create welf_grievances",
  up: [
    `CREATE TABLE welf_grievances (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      summary text NOT NULL,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'under_review', 'resolved', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_grievances_club_idx ON welf_grievances (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_grievances"],
} as const;
