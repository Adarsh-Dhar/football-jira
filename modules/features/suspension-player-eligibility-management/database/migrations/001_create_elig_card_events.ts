export const migration = {
  id: "001_create_elig_card_events",
  name: "Create elig_card_events",
  up: [
    `CREATE TABLE elig_card_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      competition text NOT NULL,
      card_type text NOT NULL,
      fixture_id uuid,
      occurred_on date NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_card_events_club_idx ON elig_card_events (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS elig_card_events"],
} as const;
