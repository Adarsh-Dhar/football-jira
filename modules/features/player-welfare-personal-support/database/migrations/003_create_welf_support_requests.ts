export const migration = {
  id: "003_create_welf_support_requests",
  name: "Create welf_support_requests",
  up: [
    `CREATE TABLE welf_support_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      request_type text NOT NULL,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'assigned', 'in_progress', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_support_requests_club_idx ON welf_support_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_support_requests"],
} as const;
