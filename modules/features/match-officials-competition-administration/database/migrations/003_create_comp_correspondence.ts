export const migration = {
  id: "003_create_comp_correspondence",
  name: "Create comp_correspondence",
  up: [
    `CREATE TABLE comp_correspondence (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      subject text NOT NULL,
      direction text,
      sent_on date,
      content_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_correspondence_club_idx ON comp_correspondence (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS comp_correspondence"],
} as const;
