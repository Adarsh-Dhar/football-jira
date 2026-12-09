export const migration = {
  id: "003_create_elig_suspensions",
  name: "Create elig_suspensions",
  up: [
    `CREATE TABLE elig_suspensions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      competition text NOT NULL,
      reason text NOT NULL,
      matches_banned integer NOT NULL,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'served', 'overturned')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_suspensions_club_idx ON elig_suspensions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS elig_suspensions"],
} as const;
