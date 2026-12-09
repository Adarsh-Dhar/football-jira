export const migration = {
  id: "003_create_rel_concerns_requests",
  name: "Create rel_concerns_requests",
  up: [
    `CREATE TABLE rel_concerns_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      summary text NOT NULL,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_concerns_requests_club_idx ON rel_concerns_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_concerns_requests"],
} as const;
