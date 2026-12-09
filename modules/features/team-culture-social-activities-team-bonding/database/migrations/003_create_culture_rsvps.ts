export const migration = {
  id: "003_create_culture_rsvps",
  name: "Create culture_rsvps",
  up: [
    `CREATE TABLE culture_rsvps (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      person_id uuid NOT NULL,
      status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'accepted', 'declined', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_rsvps_club_idx ON culture_rsvps (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS culture_rsvps"],
} as const;
