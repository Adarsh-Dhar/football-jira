export const migration = {
  id: "002_create_ppr_media_requests",
  name: "Create ppr_media_requests",
  up: [
    `CREATE TABLE ppr_media_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      outlet text NOT NULL,
      request_type text NOT NULL,
      requested_for timestamptz,
      player_id uuid,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'approved', 'declined', 'scheduled', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_media_requests_club_idx ON ppr_media_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_media_requests"],
} as const;
