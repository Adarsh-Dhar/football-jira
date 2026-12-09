export const migration = {
  id: "005_create_welf_workload_concerns",
  name: "Create welf_workload_concerns",
  up: [
    `CREATE TABLE welf_workload_concerns (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      summary text NOT NULL,
      status text NOT NULL DEFAULT 'flagged' CHECK (status IN ('flagged', 'acknowledged', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_workload_concerns_club_idx ON welf_workload_concerns (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_workload_concerns"],
} as const;
