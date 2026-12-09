export const migration = {
  id: "004_create_cevent_appearances",
  name: "Create cevent_appearances",
  up: [
    `CREATE TABLE cevent_appearances (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid,
      player_id uuid NOT NULL,
      commitment_type text NOT NULL,
      starts_at timestamptz,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'declined', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_appearances_club_idx ON cevent_appearances (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_appearances"],
} as const;
