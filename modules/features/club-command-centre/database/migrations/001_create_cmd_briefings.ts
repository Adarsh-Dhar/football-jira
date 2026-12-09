export const migration = {
  id: "001_create_cmd_briefings",
  name: "Create cmd_briefings",
  up: [
    `CREATE TABLE cmd_briefings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      briefing_date date NOT NULL,
      summary text,
      audience_role text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cmd_briefings_club_idx ON cmd_briefings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cmd_briefings"],
} as const;
