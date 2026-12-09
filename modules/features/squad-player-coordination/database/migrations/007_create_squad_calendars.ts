export const migration = {
  id: "007_create_squad_calendars",
  name: "Create squad_calendars",
  up: [
    `CREATE TABLE squad_calendars (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      title text NOT NULL,
      starts_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_calendars_club_idx ON squad_calendars (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS squad_calendars"],
} as const;
