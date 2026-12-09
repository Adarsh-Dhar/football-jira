export const migration = {
  id: "003_create_mday_incidents",
  name: "Create mday_incidents",
  up: [
    `CREATE TABLE mday_incidents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      fixture_id uuid,
      severity text,
      location text,
      occurred_at timestamptz,
      status text NOT NULL DEFAULT 'reported'
        CHECK (status IN ('reported', 'triaged', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mday_incidents_club_idx ON mday_incidents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mday_incidents"],
} as const;
