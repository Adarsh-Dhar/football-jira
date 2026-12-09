export const migration = {
  id: "002_create_comms_announcements",
  name: "Create comms_announcements",
  up: [
    `CREATE TABLE comms_announcements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      body text,
      audience text,
      published_at timestamptz,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'published')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comms_announcements_club_idx ON comms_announcements (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comms_announcements"],
} as const;
