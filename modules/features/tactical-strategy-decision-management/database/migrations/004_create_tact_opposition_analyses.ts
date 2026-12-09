export const migration = {
  id: "004_create_tact_opposition_analyses",
  name: "Create tact_opposition_analyses",
  up: [
    `CREATE TABLE tact_opposition_analyses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid,
      opponent text NOT NULL,
      summary_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_opposition_analyses_club_idx ON tact_opposition_analyses (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS tact_opposition_analyses"],
} as const;
