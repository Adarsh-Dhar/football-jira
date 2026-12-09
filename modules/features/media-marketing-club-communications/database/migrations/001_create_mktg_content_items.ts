export const migration = {
  id: "001_create_mktg_content_items",
  name: "Create mktg_content_items",
  up: [
    `CREATE TABLE mktg_content_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      content_type text,
      fixture_id uuid,
      body text,
      publish_at timestamptz,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'published')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_content_items_club_idx ON mktg_content_items (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_content_items"],
} as const;
