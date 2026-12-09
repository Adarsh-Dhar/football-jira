export const migration = {
  id: "003_create_medp_availability_feed",
  name: "Create medp_availability_feed",
  up: [
    `CREATE TABLE medp_availability_feed (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      availability_status text NOT NULL,
      source_ref text,
      received_at timestamptz,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'applied', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_availability_feed_club_idx ON medp_availability_feed (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_availability_feed"],
} as const;
