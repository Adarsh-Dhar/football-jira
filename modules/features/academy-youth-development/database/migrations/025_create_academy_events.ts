export const migration = {
  id: "025_create_academy_events",
  name: "Create academy_events",
  up: [
    `CREATE TABLE academy_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      description text,
      event_type text NOT NULL,
      location text,
      starts_at timestamptz NOT NULL,
      ends_at timestamptz NOT NULL,
      capacity integer,
      status text NOT NULL DEFAULT 'scheduled',
      registration_required boolean NOT NULL DEFAULT false,
      created_by uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT academy_events_status_check
        CHECK (status IN (
          'draft', 'scheduled', 'in_progress',
          'completed', 'cancelled'
        )),
      CONSTRAINT academy_events_time_check
        CHECK (ends_at > starts_at)
    )`,
    `CREATE INDEX academy_events_club_time_idx
      ON academy_events (club_id, starts_at)`,
    `CREATE INDEX academy_events_type_idx
      ON academy_events (club_id, event_type, status)`,
  ],
  down: [
    "DROP TABLE IF EXISTS academy_events",
  ],
} as const;
