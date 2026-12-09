export const migration = {
  id: "001_create_media_media_requests",
  name: "Create media_media_requests",
  up: [
    `CREATE TABLE media_media_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      outlet text,
      requested_by text,
      due_at timestamptz,
      status text NOT NULL DEFAULT 'received'
        CHECK (status IN ('received', 'approved', 'declined')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX media_media_requests_club_idx ON media_media_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS media_media_requests"],
} as const;
