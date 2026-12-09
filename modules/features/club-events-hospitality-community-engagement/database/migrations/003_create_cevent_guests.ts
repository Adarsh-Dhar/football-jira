export const migration = {
  id: "003_create_cevent_guests",
  name: "Create cevent_guests",
  up: [
    `CREATE TABLE cevent_guests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      guest_name text NOT NULL,
      organisation text,
      invited_by text,
      status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'confirmed', 'declined', 'attended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_guests_club_idx ON cevent_guests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_guests"],
} as const;
