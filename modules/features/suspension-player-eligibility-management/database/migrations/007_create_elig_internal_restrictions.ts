export const migration = {
  id: "007_create_elig_internal_restrictions",
  name: "Create elig_internal_restrictions",
  up: [
    `CREATE TABLE elig_internal_restrictions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      restriction_type text NOT NULL,
      reason text,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lifted')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_internal_restrictions_club_idx ON elig_internal_restrictions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS elig_internal_restrictions"],
} as const;
