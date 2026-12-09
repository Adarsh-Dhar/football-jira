export const migration = {
  id: "002_create_cmd_calendar_events",
  name: "Create cmd_calendar_events",
  up: [
    `CREATE TABLE cmd_calendar_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      starts_at timestamptz NOT NULL,
      ends_at timestamptz,
      module_ref text,
      location text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cmd_calendar_events_club_idx ON cmd_calendar_events (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cmd_calendar_events"],
} as const;
