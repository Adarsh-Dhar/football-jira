export const migration = {
  id: "002_create_cevent_registrations",
  name: "Create cevent_registrations",
  up: [
    `CREATE TABLE cevent_registrations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      attendee_name text NOT NULL,
      attendee_type text,
      status text NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_registrations_club_idx ON cevent_registrations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_registrations"],
} as const;
