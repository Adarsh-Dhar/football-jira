export const migration = {
  id: "003_create_fixt_matchweeks",
  name: "Create fixt_matchweeks",
  up: [
    `CREATE TABLE fixt_matchweeks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      label text NOT NULL,
      starts_on date NOT NULL,
      ends_on date NOT NULL,
      status text NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fixt_matchweeks_club_idx ON fixt_matchweeks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fixt_matchweeks"],
} as const;
