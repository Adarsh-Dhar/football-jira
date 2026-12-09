export const migration = {
  id: "026_create_event_participants",
  name: "Create event_participants",
  up: [
    `CREATE TABLE event_participants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL
        REFERENCES academy_events (id) ON DELETE CASCADE,
      participant_type text NOT NULL,
      participant_id uuid NOT NULL,
      rsvp_status text NOT NULL DEFAULT 'pending',
      checked_in_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT event_participants_unique
        UNIQUE (event_id, participant_type, participant_id),
      CONSTRAINT event_participants_type_check
        CHECK (participant_type IN ('player', 'guardian', 'staff')),
      CONSTRAINT event_participants_rsvp_check
        CHECK (rsvp_status IN ('pending', 'confirmed', 'declined', 'waitlisted'))
    )`,
    `CREATE INDEX event_participants_event_idx
      ON event_participants (event_id, rsvp_status)`,
    `CREATE INDEX event_participants_participant_idx
      ON event_participants (participant_type, participant_id)`,
    `CREATE INDEX event_participants_club_idx
      ON event_participants (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS event_participants",
  ],
} as const;
