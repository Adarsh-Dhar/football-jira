export const migration = {
  id: "001_create_culture_events",
  name: "Create culture_events",
  up: [
    `CREATE TABLE culture_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      event_type text NOT NULL,
      starts_at timestamptz NOT NULL,
      venue text,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'confirmed', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_events_club_idx ON culture_events (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS culture_events"],
} as const;
