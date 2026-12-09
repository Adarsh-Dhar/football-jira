export const migration = {
  id: "004_create_media_statements",
  name: "Create media_statements",
  up: [
    `CREATE TABLE media_statements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      body text,
      spokesperson_id uuid,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'legal_review', 'approved', 'released')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX media_statements_club_idx ON media_statements (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS media_statements"],
} as const;
