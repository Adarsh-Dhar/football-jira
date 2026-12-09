export const migration = {
  id: "004_create_season_calendar_entries",
  name: "Create season_calendar_entries",
  up: [
    `CREATE TABLE season_calendar_entries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      season_id uuid,
      entry_type text,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'confirmed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX season_calendar_entries_club_idx ON season_calendar_entries (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS season_calendar_entries"],
} as const;
