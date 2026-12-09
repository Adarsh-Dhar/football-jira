export const migration = {
  id: "002_create_mktg_calendar_entries",
  name: "Create mktg_calendar_entries",
  up: [
    `CREATE TABLE mktg_calendar_entries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      content_id uuid,
      starts_at timestamptz,
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'done', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_calendar_entries_club_idx ON mktg_calendar_entries (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_calendar_entries"],
} as const;
