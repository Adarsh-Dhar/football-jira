export const migration = {
  id: "006_create_ppr_content_calendar",
  name: "Create ppr_content_calendar",
  up: [
    `CREATE TABLE ppr_content_calendar (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      platform text NOT NULL,
      scheduled_at timestamptz,
      player_id uuid,
      status text NOT NULL DEFAULT 'idea' CHECK (status IN ('idea', 'drafted', 'approved', 'published')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_content_calendar_club_idx ON ppr_content_calendar (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_content_calendar"],
} as const;
