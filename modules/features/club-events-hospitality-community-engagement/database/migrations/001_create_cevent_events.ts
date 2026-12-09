export const migration = {
  id: "001_create_cevent_events",
  name: "Create cevent_events",
  up: [
    `CREATE TABLE cevent_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      event_type text NOT NULL,
      starts_at timestamptz NOT NULL,
      venue text,
      description text,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'confirmed', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_events_club_idx ON cevent_events (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_events"],
} as const;
